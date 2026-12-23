// 게임 규칙과 화면: 상태, 상호작용, 퀘스트, 할 일, 도장, 지도, 저장
import * as THREE from 'three';
import { pointInPoly, closestOnPoly, polyBounds } from './world.js';
import { SEASONS, SEASON_LABEL, SETTING_LABEL, seasonSetting, setSeasonSetting, seasonState, dateOfDay } from './season.js';
import { makeBike } from './player.js';
import { Dining, MEALS, fmtH, isMeal } from './dining.js';
import { Catalog, clash, gridHTML, hm, WEEKDAYS, EARLY, LATE, COLORS } from './timetable.js';
import { EXAM, examOf, heldOf, gradeOfCourse, runExam, runAllNight } from './exam.js';
import { openCert, openPost, postOpen, CERT_FEE, officeOf, officeAction } from './errands.js';
import { openNotices } from './notices.js';
import { MT, runMT } from './story_mt.js';
import { runSpeaking } from './speaking.js';
import { meetState, runTeamMeet, runTeamPT, reschedulePT } from './story_team.js';
import { openCC, ccZone, runCC, wa, CC_STEPS } from './story_cc.js';
import { VOLLEY, runVolley } from './story_volley.js';
import { runJeonnong } from './story_sports.js';
import { chooseWish, runWish } from './story_wish.js';
import { FEST, runFest } from './story_fest.js';
import { runTroika } from './story_troika.js';
import { termDone, openPortal, runTermEnd, openVacation, jongInvite, jongAgain, RETAKE, dropOld } from './story_end.js';
import { CONV, convPay, runConvJob, quickConvJob } from './story_conv.js';
import { POOL, runPool } from './story_pool.js';
import { openLife, openAudit, lifeAction, startDungeon } from './uoslife.js';
import { drillAction } from './story_army.js';
import { JJAJANG, runJjajang } from './story_jjajang.js';
import { dozes, doze } from './story_advise.js';
import { roomsAction } from './story_club.js';
import { runHawk, runFish, runSwim, looTick } from './campus_fun.js';
import { runJjak } from './story_jjak.js';
import { runNight } from './story_night.js';
import { hiddenTick } from './baebong_hidden.js';
import { bungeoTick } from './ccc_bungeo.js';
import { runRace, raceTick, raceOn, RACE } from './bike_race.js';
import { Router, RouteLine, ROUTE_FILL, WALK_SPEED } from './route.js';
import { openChangelog } from './changelog.js';
import { Fun, festDate } from './events.js';
import { Story } from './story.js';
import { Tutorial } from './tutorial.js';
import { Director } from './cine.js';
import { PhotoMode } from './photomode.js';
import { Chat } from './chat.js';
import { Sugang } from './sugang.js';
import { goHome } from './commute.js';
import { PLACE_CARDS, QUEST_CARDS, TOUR_CARDS, PLACE_MENU_CARDS, PLACE_KNOW, placeMenuCard, shopBg } from './placeinfo.js';
import { portrait } from './portrait.js';
import { runIdCard, showIdCard, runIdPlus } from './idcard.js';
import { runTennis, runFreeThrow } from './court_games.js';
import { runCafeteria, runPrint, runShop, runCafe, runScholar, runDiner, runWorkout, runStudy, runBookJob, runKagong, runBungeo } from './facility.js';
import { ROOMS, runRoom } from './story_room.js';
import { Kiosk } from './kiosk.js';
import { runBooth, BOOTH } from './photobooth.js';
import { openAlbum } from './photo.js';
import { openFeedback } from './feedback.js';
import { WallGiant } from './wallgiant.js';
import { quizTopic, QUIZ_TOPIC } from './quiz_topics.js';
import { Bgm } from './bgm.js';
import { sfx } from './sfx.js';
import { Ambience } from './ambience.js';
import { Chatter } from './chatter.js';
import { CAST, greetProf } from './story_freshman.js';
import { runGreet } from './story_greet.js';
import { MEETS, placeOf } from './meetup.js';
import { SPAWN } from './story_ceremony.js';
import { PeakView } from './seoulview.js';
import { checkAchievements, currentTitle, achievementsHTML, LEVEL_TITLES } from './achievements.js';
import { profile, title as personTitle, KIND_LABEL } from './population.js';
import { runTrace, traceOpen } from './story_trace.js';
import { runFestPrep } from './story_festprep.js';
import { runBook } from './story_book.js';
import {
  COLLEGES, deptOf, SUBJECTS, QUIZ, PLACES, SHOPS, ITEMS, CATS, PEOPLE, MAIN_QUESTS, SIDE_QUESTS,
  WISHES, SHOWS, MUSEUM_FACTS, VIEW_LINES, FOOD_SPOTS, FOOD_TYPES, FOOD_HOURS, shopOpen, signPoi, ttCredits, bungeoSeason, CAFES, cafeCount,
} from './content.js';

const SAVE_KEY = 'uos-online-save-v1';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// 화면 모양 C (사용자 2026-12-23): 알림·창 제목·단추 글자에서 이모지를 뺀다. ©·®·™ 은 남기고, 이모지뿐인 글은 그대로 둔다
const noEmoji = (s) => { const t = String(s).replace(/(?![©®™])\p{Extended_Pictographic}[\uFE0E\uFE0F]?(?:\u200D\p{Extended_Pictographic}[\uFE0E\uFE0F]?)*|[\uFE0F\u20E3]/gu, '').replace(/\s{2,}/g, ' ').trim(); return t || String(s); };
const won = (n) => `₩${Math.round(n).toLocaleString('ko-KR')}`;
const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const GRADES = [['F', 0], ['D+', 1.5], ['B0', 3.0], ['A+', 4.5]];
const TERM_DAYS = 112; // 한 학기 = 게임 112일 (season.js와 같다)
const LESSON_XP = 0.1; // 수업(청강 포함)·시험 경험치 배율: 한 레벨 = 100 으로 바꾸며 1/10 (사용자 2026-12-10 "오케이": 그대로면 졸업 때 Lv.500 넘음)

export function hasSave() {
  try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { return null; }
}

// 서브 퀘스트 → 그 장소에 들어서면 바로 하는 행동 (game.sideArrive)
// 주 퀘스트 parts 가운데 장소 행동으로 하는 칸: 행동 → [퀘스트 id, 칸 번호] (mainTurn)
const MAIN_PART_ACT = { gohome: ['sem2', 0], career: ['sem2', 4], sugang: ['sem2', 1], audit: ['sem2', 2], major: ['sem2', 3], portal: ['termend', 1], vacation: ['vacation', 0], myroom: [['vacation', 1], ['sem2', 0]] }; // 메뉴로 하는 칸도 (사용자 2026-12-09 깜빡임 점검). 자취방 단추는 방학 '자취방 구하기'와 2학기 '첫 밤' 두 칸
const SIDE_ACT = { q6: 'wish', q7: 'view', gym: 'exercise', jjajang: 'jjajang', pool: 'pool', booth: 'photobooth', volley: 'volley', jobs: 'convjob', dorm: 'dormlife', laptop: 'ithelp', clubroom: 'rooms', clubact: 'rooms', council: 'rooms', tennis: 'tennis', bball: 'freethrow', kagong: 'kagong', bungeo: 'bungeo', bikerace: 'bikerace', cafe5: 'food', fish: 'fish', swim: 'swim' }; // 서브 퀘스트 → 도착하면 바로 하는 행동 (테니스·자유투도, 감사 2026-12-10). 카페 맛집은 그 카페 메뉴판, 하늘못 잉어 잡기·수영 (사용자 2026-12-10)
// 고양이를 쓰다듬으면 머리 위로 떠오르는 하트 (사용자 2026-12-07 "고양이 쓰다듬으면 하트가 나오게")
let heartTex = null;
function heartTexture() {
  if (heartTex) return heartTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  g.beginPath(); g.moveTo(32, 56);
  g.bezierCurveTo(4, 36, 4, 10, 20, 10); g.bezierCurveTo(28, 10, 32, 17, 32, 21);
  g.bezierCurveTo(32, 17, 36, 10, 44, 10); g.bezierCurveTo(60, 10, 60, 36, 32, 56);
  g.fillStyle = '#ff5b7f'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#ffffff'; g.stroke();
  heartTex = new THREE.CanvasTexture(c); heartTex.colorSpace = THREE.SRGBColorSpace;
  return heartTex;
}

// 따릉이 거치대 칸 수 (사용자 2026-12-09 "웅 다 반영해줘": 지도 디테일 제안 #4). OSM amenity=bicycle_rental capacity.
// 후문만 칸 수대로 길게 둔다 (28칸, 약 20m). 다른 대여소는 예전처럼 3.2m 거치대에 자전거 셋
const DOCKS = { '서울시립대 후문': 28 };
// 지도 위 길·목표 색: 주 퀘스트 노랑, 서브 파랑
const MAP_MAIN = '#f2b51c', MAP_SUB = '#2f86ff';
// 퀘스트 행동 이름 → 그 장소 단추 이름 (다른 것만, game.ringDo)
// 등교 중 시계 빠르기 (commute.js): 걷는 빠르기 약 6m/s(player.js SPEED.walk) 로 게임 1분에 75m(등교 창 여유 시간 어림)를 가게. 1분 = 현실 12.5초
const COMMUTE_RATE = 6 / 75;
const RING_BTN = { enroll: 'sugang' };
// 기록으로 끝나는 서브 퀘스트가 바라는 단추 (game.js guideButtons): 땀 흘리기 = 운동하기, 첫 알바 = 편의점·서점 알바, 생활관 = 생활관 생활, 짜장면 = 시켜 먹기
const SIDE_BTN = { idplus: ['idfood', 'iddoor'], gym: ['exercise'], jobs: ['convjob', 'job'], dorm: ['dormlife'], jjajang: ['jjajang'], cc: ['ccpick'], army: ['vacation'] };

export class Game {
  constructor(ctx) {
    Object.assign(this, ctx); // world, data, player, cam, input, scene, crowd?, opts, menus, courses
    this.dining = new Dining(this.menus);
    this.catalog = new Catalog(this.courses);
    this.modalOpen = false;
    this.mapOpen = false;
    this.zoneOf = new Map();
    this.zoneTimer = 0;
    this.hudTimer = 0;
    this.saveTimer = 0;
    this.miniTimer = 0;
    this.waypoint = null;
    this.dest = null;      // 길 안내 목적지 { name, x, z }
    this.route = null;     // { pts, len }
    this.routeTimer = 0;
    this.current = null; // 지금 상호작용할 대상
    this.nearPlaces = [];
    this.buildBikes(); // 장소보다 먼저: 간판 가게 노란 원이 정류장을 피한다 (resolvePlaces)
    this.resolvePlaces();
    this.buildBeacon();
    this.fun = new Fun(this); // 이루매 숨바꼭질, 분실물, 하루 행사 (events.js)
    this.catCount = CATS.length; // 업적 '고양이 박사' (achievements.js)
    this.buildMapBase();
    // 길 두 갈래 (사용자 2026-12-07): 주 퀘스트 = 노랑 questLine, 서브 퀘스트·번개·지도에서 고른 곳 = 파랑 routeLine (this.dest). 겹치면 파랑이 위
    this.routeLine = new RouteLine(this.scene, this.world, ROUTE_FILL.sub, 0.19); this.routeLine.mesh.renderOrder = 4;
    this.questLine = new RouteLine(this.scene, this.world, ROUTE_FILL.main);
    this.buildDestinations();
    this.bindUI();
    this.cineOpen = false; // 이야기 대화, 장 시작·완료 화면 (story.js)
    this.story = new Story(this);
    this.tut = new Tutorial(this); // 처음 조작 익히기 (프롤로그 첫 단계)
    this.cine = new Director(this); // 장면 연출 (cine.js): 페이드, 1인칭, 줌, 세트 …
    this.photo = new PhotoMode(this); // 사진기 (C): 1인칭으로 찍어 앨범에
    this.giant = new WallGiant(this); // 창공관 벽 속 거인 (손으로 두드리기)
    this.bgm = new Bgm(); // 배경 음악 (첫 누름에 시작, ⚙️ 메뉴에서 끄기)
    this.amb = new Ambience(this); // 주변 소리: 새·매미·귀뚜라미·웅성거림 (효과음 켜고 끄기를 따른다)
    this.input.lockOK = () => this.running && !this.modalOpen && !this.mapOpen && !this.overlayOpen && !this.cineOpen && !this.photo.on && !this.chat.on; // 마우스 잡기 (player.js Input)
    this.chat = new Chat(this); // 우리 과 단톡방 (P): 공지, 수다, 번개 초대 → 모임 자리 (meetup.js)
    this.sugang = new Sugang(this); // PC방 수강신청 풀코스
    this.kiosk = new Kiosk(this); // 중앙도서관 좌석 발권기
    this.peakView = new PeakView(this); // 배봉산 정상 야경 연출 (seoulview.js)
    this.chatter = new Chatter(this); // 지나가는 학생 한마디 말풍선
  }
  mainQuest() { return this.s ? MAIN_QUESTS[this.s.quest] : null; }
  // 지금 주 퀘스트가 기다리는 행동인가. 차례면 영업시간·시각 조건 없이 한다 (사용자 2026-12-07 "1 예": 주 퀘스트는 놓침 없이)
  //   place: 그 단추가 있는 장소 id (있으면 투어 칸의 장소도 맞아야: 행정 투어 '전농관 카페 이룸' 칸에 학생회관 카페가 깜빡였다, QA 2026-12-09)
  mainTurn(type, place) {
    const q = this.mainQuest(), G = q?.goal;
    if (!G) return false;
    if (G.action === type) return true;
    if (G.tour) return this.questParts(q).some((o, i) => !o.done && G.tour[i][0] === type && (!place || !G.tour[i][1] || G.tour[i][1] === place));
    const k = MAIN_PART_ACT[type];
    return !!k && (Array.isArray(k[0]) ? k : [k]).some(([id, i]) => id === q.id && !this.questParts(q)[i]?.done);
  }
  deptName() { return deptOf(this.s).name; }

  // ---------------------------------------------------------- 장소 찾기
  resolvePlaces() {
    const { world, data } = this;
    this.places = [];
    for (const p of PLACES) {
      const P = { ...p, polys: [], point: null, range: 0 };
      if (p.b) {
        const names = [].concat(p.b);
        P.polys = world.colliders.filter((c) => names.includes(c.name) && c.campus && !c.water).map((c) => c.pts);
        P.range = 7;
      } else if (p.area) {
        P.polys = data.areas.filter((a) => a.name === p.area && (p.campus === undefined || a.campus === p.campus)).map((a) => a.pts);
        P.range = 4;
      } else if (p.poi) {
        const q = data.pois.find((o) => o.cat === p.poi.cat && (!p.poi.name || o.name === p.poi.name) && (p.poi.campus === undefined || o.campus === p.poi.campus));
        if (q) P.point = q.p;
        P.range = p.r || 8;
        P.signAt = q && world.signSpots?.get(q);
      } else if (p.point) {
        P.point = p.point; P.range = p.r || 10;
        const q = p.sign && signPoi(data, p);
        P.signAt = q && world.signSpots?.get(q);
      }
      // 간판이 있는 가게: 간판 앞 땅에서 F (같은 건물 가게도 간판마다 따로, 건물 한가운데 찍힌 점은 밖에서 못 닿던 것)
      if (P.signAt) { P.point = [P.signAt.x, P.signAt.z]; P.range = 2.6; }
      if (!P.polys.length && !P.point) { console.warn('장소를 못 찾음', p.name); continue; }
      if (P.polys.length) {
        const big = P.polys.slice().sort((a, b) => area(b) - area(a))[0];
        P.anchor = centroid(big);
        P.bounds = polyBounds(P.polys.flat());
      } else P.anchor = P.point;
      P.spot = this.walkableNear(P);
      if (P.b) P.spot = this.mainDoor(P) || P.spot; // 건물은 주출입구 앞
      if (P.signAt) { // 간판 가게는 노란 원도 간판 앞 (F 거리 2.6m 안. 비켜 잡으면 원에 서도 못 들어갔다, 사용자 2026-12-07 PC방)
        const { x, z } = P.signAt;
        const bikeNear = (a, b) => this.stations.some((st) => Math.hypot(st.x - a, st.z - b) < 2.3); // 따릉이 정류장 2m 안이면 F 가 '따릉이'로 간다 (김밥천국)
        const free = [0, 0.7, 1.4, 2].flatMap((r) => Array.from({ length: r ? 12 : 1 }, (_, k) => [x + Math.cos(k * Math.PI / 6) * r, z + Math.sin(k * Math.PI / 6) * r])).find(([a, b]) => !this.world.isBlocked(a, b, 0.5) && !bikeNear(a, b));
        if (free) P.spot = free;
      }
      this.places.push(P);
    }
    this.placeById = Object.fromEntries(this.places.map((p) => [p.id, p]));
  }
  placeDist(P, x, z) {
    if (P.point) return Math.max(0, Math.hypot(x - P.point[0], z - P.point[1]) - P.range);
    if (P.bounds && (x < P.bounds.minx - 40 || x > P.bounds.maxx + 40 || z < P.bounds.minz - 40 || z > P.bounds.maxz + 40)) return 99;
    let best = Infinity;
    for (const pts of P.polys) {
      const d = pointInPoly(x, z, pts) ? 0 : closestOnPoly(x, z, pts).d;
      if (d < best) best = d;
    }
    return Math.max(0, best - P.range);
  }
  // 장소 근처에서 걸어 다닐 수 있는 점 (인물, 고양이 자리)
  // 건물 장소의 자리 = 주출입구 앞 (사용자 2026-12-07: "진짜 건물 입구였으면, 도서관 뒷문으로 안내하더라").
  //   출입구 자료(entrances.js, OSM entrance=main)에서 주출입구를 먼저, 여럿이면 간판·차양이 있는 문, 그다음 자료 순서
  mainDoor(P) {
    const W = this.world, names = [].concat(P.b);
    const rank = (e) => (e.main ? 4 : 0) + (e.look?.text ? 2 : 0) + (e.look?.type === 'box' || e.look?.type === 'frame' ? 1 : 0);
    const doors = (W.entrances || []).filter((e) => names.includes(e.name) && !e.deck).sort((a, b) => rank(b) - rank(a)); // deck: 구름다리 2층 문은 빼고
    for (const e of doors) for (const r of [2.5, 3.5, 5]) {
      const x = e.x + e.nx * r, z = e.z + e.nz * r;
      if (!W.isBlocked(x, z, 0.8) && W.terrain.inBounds(x, z, 10)) return [x, z];
    }
    return null;
  }
  walkableNear(P) {
    const [ax, az] = P.anchor;
    const ok = (x, z) => !this.world.isBlocked(x, z, 0.8) && this.world.terrain.inBounds(x, z, 10);
    if (!P.b && ok(ax + 2, az + 2)) return [ax + 2, az + 2];
    for (let r = 4; r < 90; r += 2) {
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2 + r * 0.1;
        const x = ax + Math.cos(a) * r, z = az + Math.sin(a) * r;
        if (ok(x, z) && (!P.b || this.placeDist(P, x, z) <= 0)) return [x, z];
      }
    }
    return [ax, az];
  }

  // 장소 자리에서 조금 떨어진 빈자리 (인물, 고양이가 상호작용 자리를 막지 않게)
  offsetSpot(P, minR = 8, maxR = 16, turn = 0) {
    const [sx, sz] = P.spot;
    for (let r = minR; r <= maxR + 20; r += 1.5) {
      for (let k = 0; k < 24; k++) {
        const a = turn + (k / 24) * Math.PI * 2;
        const x = sx + Math.cos(a) * r, z = sz + Math.sin(a) * r;
        if (this.world.isBlocked(x, z, 1.0) || !this.world.terrain.inBounds(x, z, 10)) continue;
        if (P.b && this.placeDist(P, x, z) > 6) continue;
        return [x, z];
      }
    }
    return P.spot;
  }

  // ---------------------------------------------------------- 따릉이 정류장
  buildBikes() {
    this.stations = [];
    const g = new THREE.Group();
    const rackMat = new THREE.MeshStandardMaterial({ color: '#8a9196', metalness: 0.5, roughness: 0.4 });
    for (const p of this.data.pois.filter((o) => o.cat === 'bicycle_rental')) {
      let [x, z] = p.p;
      if (this.world.isBlocked(x, z, 1)) {
        const s = this.walkableNear({ anchor: [x, z], b: null });
        [x, z] = s;
      }
      // 포장 면 위 높이 (바퀴가 묻히지 않게): 바퀴 닿는 앞뒤 자리마다 재서 비탈을 따라 기울인다
      const G = (px, pz) => this.world.terrain.heightAt(px, pz) + (this.world.paveLift ? this.world.paveLift(px, pz) : 0);
      const y = G(x, z);
      if (DOCKS[p.name]) { const [cx, cz] = this.longRack(g, rackMat, x, z, DOCKS[p.name], G); this.stations.push({ name: p.name, x: cx, z: cz, y: G(cx, cz) }); continue; }
      const rack = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.08), rackMat);
      rack.position.set(x, y + 0.7, z);
      g.add(rack);
      const S = 0.95, F = 0.68 * S, Bk = 0.38 * S;
      for (let i = 0; i < 3; i++) {
        const b = makeBike(), bx = x - 1.1 + i * 1.1, bz = z + 0.1;
        // 앞이 -z (rotation.y = π): 앞바퀴 bz - F, 뒷바퀴 bz + Bk
        const yf = G(bx, bz - F), yb = G(bx, bz + Bk);
        b.position.set(bx, yb + (yf - yb) * Bk / (F + Bk), bz);
        b.rotation.y = Math.PI;
        b.rotation.x = Math.atan2(yf - yb, F + Bk);
        b.scale.setScalar(S);
        g.add(b);
      }
      this.stations.push({ name: p.name, x, z, y });
    }
    this.scene.add(g);
  }
  // 칸 수가 정해진 긴 거치대 (DOCKS): 가까운 차도를 따라 한 줄, 칸마다 기둥 (0.72m 간격), 세 칸에 한 대꼴로 자전거 (앞이 차도 반대쪽).
  // 차도 가장자리에서 1.6m 넘게 띄운다. 기둥과 자전거는 한 번에 그린다 (InstancedMesh)
  longRack(g, rackMat, x, z, n, G) {
    let best = null;
    for (const r of this.data.roads) {
      if (r.area || r.pts.length < 2 || /^(footway|steps|path|cycleway|pedestrian)$/.test(r.t)) continue;
      for (let i = 1; i < r.pts.length; i++) {
        const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
        if (L2 < 1e-6) continue;
        const s = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)), qx = ax + dx * s, qz = az + dz * s, d = Math.hypot(x - qx, z - qz);
        if (!best || d < best.d) { const L = Math.sqrt(L2); best = { d, qx, qz, t: [dx / L, dz / L], hw: (r.w || 5) / 2 }; }
      }
    }
    const t = best ? best.t : [1, 0];
    let nx = -t[1], nz = t[0];
    if (best && (x - best.qx) * nx + (z - best.qz) * nz < 0) { nx = -nx; nz = -nz; }
    const off = best ? Math.max(best.d, best.hw + 1.6) : 0, cx = best ? best.qx + nx * off : x, cz = best ? best.qz + nz * off : z;
    const L = n * 0.72, yaw = Math.atan2(-t[1], t[0]);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(L, 0.08, 0.08), rackMat);
    bar.position.set(cx, G(cx, cz) + 0.7, cz); bar.rotation.y = yaw; g.add(bar);
    const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.7, 0.07), rackMat, n), m = new THREE.Matrix4();
    for (let k = 0; k < n; k++) { const s = -L / 2 + 0.36 + k * 0.72, px = cx + t[0] * s, pz = cz + t[1] * s; m.makeTranslation(px, G(px, pz) + 0.35, pz); posts.setMatrixAt(k, m); }
    g.add(posts);
    const proto = makeBike(), S = 0.95, F = 0.68 * S, Bk = 0.38 * S, ks = [...Array(n).keys()].filter((k) => k % 3 === 1);
    const bikes = new THREE.InstancedMesh(proto.geometry, proto.material, ks.length); bikes.castShadow = true;
    const up = new THREE.Vector3(0, 1, 0), f = new THREE.Vector3(), xa = new THREE.Vector3(), ya = new THREE.Vector3(), sc = new THREE.Vector3(S, S, S), q = new THREE.Quaternion(), pos = new THREE.Vector3();
    ks.forEach((k, i) => {
      const s = -L / 2 + 0.36 + k * 0.72, bx = cx + t[0] * s - nx * 0.1, bz = cz + t[1] * s - nz * 0.1;
      const yf = G(bx + nx * F, bz + nz * F), yb = G(bx - nx * Bk, bz - nz * Bk); // 앞바퀴 (차도 반대쪽), 뒷바퀴
      f.set(nx * (F + Bk), yf - yb, nz * (F + Bk)).normalize(); xa.crossVectors(up, f).normalize(); ya.crossVectors(f, xa);
      q.setFromRotationMatrix(m.makeBasis(xa, ya, f)); pos.set(bx, yb + (yf - yb) * Bk / (F + Bk), bz);
      bikes.setMatrixAt(i, m.compose(pos, q, sc));
    });
    g.add(bikes);
    return [cx, cz];
  }

  // ---------------------------------------------------------- 길 안내
  // 목적지 목록: 이름 있는 캠퍼스 건물(주출입구 앞), 게임 장소(정문, 광장, 매점 …)
  buildDestinations() {
    const W = this.world, out = [], seen = new Set();
    // 출입구 앞 2m (주출입구 먼저). 길 안내는 이 가운데 가장 빨리 닿는 문으로 간다
    const doors = (name) => (W.entrances || []).filter((e) => e.name === name && !e.deck).sort((a, b) => (b.main ? 1 : 0) - (a.main ? 1 : 0))
      .map((e) => [e.x + e.nx * 2, e.z + e.nz * 2]).filter(free);
    const free = ([x, z]) => !W.isBlocked(x, z, 0.3) && W.terrain.inBounds(x, z, 5);
    // 출입구 자료가 없는 건물: 벽 바깥 2.5m 를 따라 10m 마다
    const around = (pts) => {
      const res = [];
      for (let i = 0; i < pts.length; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length], L = Math.hypot(bx - ax, bz - az);
        for (let k = 0.5; k < L / 10; k++) {
          const t = k * 10 / L, x = ax + (bx - ax) * t, z = az + (bz - az) * t, nx = -(bz - az) / L, nz = (bx - ax) / L;
          for (const sg of [1, -1]) { const q = [x + nx * 2.5 * sg, z + nz * 2.5 * sg]; if (!pointInPoly(q[0], q[1], pts) && free(q)) { res.push(q); break; } }
        }
      }
      return res.slice(0, 16);
    };
    const blds = this.data.buildings.filter((b) => b.campus && b.name && b.area > 60).sort((a, b) => b.area - a.area);
    for (const b of blds) {
      if (seen.has(b.name)) continue;
      seen.add(b.name);
      const ds = doors(b.name), spot = ds[0] || this.walkableNear({ anchor: b.c, b: null });
      out.push({ name: b.name, x: spot[0], z: spot[1], kind: 'bld', icon: '🏫', pts: b.pts, doors: ds.length ? ds : [spot, ...around(b.pts)] });
    }
    for (const P of this.places) {
      if (seen.has(P.name)) continue;
      seen.add(P.name);
      // 표시 자리가 건물이나 못 안이면 둘레 여러 곳을 도착 후보로
      const ring = W.isBlocked(P.anchor[0], P.anchor[1], 0) ? [6, 12].flatMap((r) => [...Array(8)].map((_, k) => [P.anchor[0] + Math.cos(k * Math.PI / 4) * r, P.anchor[1] + Math.sin(k * Math.PI / 4) * r])).filter(free) : [];
      out.push({ name: P.name, x: P.spot[0], z: P.spot[1], kind: 'place', icon: P.icon || '📍', doors: [P.spot, ...ring] });
    }
    this.dests = out;
  }
  setDest(d) {
    this.dest = d; this.waypoint = [d.x, d.z]; this.routeTimer = 0;
    this.updateRoute();
    const r = this.route;
    this.toast(`📌 ${d.short || d.name}(으)로 길 안내${r ? ` · ${fmtDist(r.len)}, 걸어서 약 ${walkMin(r.len)}분` : ''}`);
    this.refreshHUD();
  }
  clearDest(msg) {
    this.dest = null; this.waypoint = null; this.route = null; this.routeLine.hide();
    if (msg) this.toast(msg);
    this.refreshHUD();
  }
  updateRoute() {
    if (!this.waypoint) return;
    this.router ||= new Router(this.data, this.world);
    const p = this.player.pos, goals = this.dest && this.dest.doors || [[this.dest ? this.dest.x : this.waypoint[0], this.dest ? this.dest.z : this.waypoint[1]]];
    const r = this.router.route(p.x, p.z, goals, undefined, p.y); // p.y: 육교 위인지 밑인지
    this.route = r;
    if (r) { this.waypoint = r.end; this.routeLine.set(r.pts); } else this.routeLine.hide();
  }

  // ---------------------------------------------------------- 자동 길 따라가기
  // 교수님·송윤 2026-12-08 "길을 자동으로 따라가는 기능도 있으면 좋겠네요", "따라가기를 ON OFF 할 수 있는 키": G 또는 🧭 단추.
  //   파란 길(지도·서브 퀘스트에서 고른 곳)이 있으면 그 길, 없으면 노란 길(주 퀘스트)을 따라 걷는다. Shift 를 누르고 있으면 뛴다(자전거면 세게).
  //   WASD·스틱으로 직접 움직이거나, 창·장면이 열리거나, 따라가던 길이 바뀌거나 끝나거나, 3초 넘게 막히면 꺼진다. 지도를 보는 동안은 멈춰 기다린다
  // 따라갈 수 있는 길: 파란 길(서브 퀘스트·번개·지도에서 고른 곳), 노란 길(주 퀘스트)
  autoPaths() {
    const p = this.player.pos, blue = this.waypoint && this.route?.pts?.length > 1 ? { kind: 'blue', pts: this.route.pts } : null;
    if (this.dgGoal) return { blue, yellow: null };
    const tg = this.targetPos(); // 노란 길은 목표 10m 안에서 지워진다: 남은 몇 m 는 곧장
    const yellow = this.questRoute?.pts?.length > 1 ? { kind: 'yellow', pts: this.questRoute.pts } : tg && Math.hypot(tg[0] - p.x, tg[1] - p.z) < 12 ? { kind: 'yellow', pts: [[p.x, p.z], tg] } : null;
    return { blue, yellow };
  }
  // 노란 길을 골랐으면 노란 길만, 아니면 파란 길 먼저 (새로 고른 파란 길은 이어서 따라간다)
  autoPath() { const { blue, yellow } = this.autoPaths(); return this.autoPick === 'yellow' ? yellow : blue || yellow; }
  // 주 퀘스트(노란 길)와 서브 퀘스트·고른 곳(파란 길)이 둘 다 있으면 G 를 눌렀을 때 어느 길을 따라갈지 단추로 고른다 (사용자 2026-12-09)
  autoChoose() {
    const q = MAIN_QUESTS[this.s.quest], d = this.dest, sq = d?.side && SIDE_QUESTS.find((o) => o.id === d.side);
    this.modal('🧭 어느 길을 따라갈까요?', `<p class="muted small">고른 길을 따라 뛰어가요. 다시 ${this.input.isTouch ? '메뉴의 [길 따라가기]를 누르면' : 'G 를 누르면'} 멈춰요.</p>`, [
      { label: `🟡 주 퀘스트 · ${q?.title || '노란 길'}`, cls: 'primary', onClick: () => this.toggleAuto(true, '', false, 'yellow') },
      { label: `🔵 ${sq ? `서브 퀘스트 · ${sq.title}` : `파란 길 · ${d?.name || '고른 곳'}`}`, cls: 'primary', onClick: () => this.toggleAuto(true, '', false, 'blue') },
      { label: '닫기' }]);
  }
  // 1인칭 (V, 사용자 2026-12-10 "1인칭 기능도 넣을까? 단축키 v 누르면 1인칭 되는"): 카메라만 바뀌고 걷기·F·손은 그대로 (player.js FollowCam.fp)
  toggleFP() {
    const on = !this.cam.fp;
    this.cam.setFP(on);
    this.toast(on ? '👁️ 1인칭으로 봐요 · V 를 한 번 더 누르면 돌아와요' : '🧍 3인칭으로 돌아왔어요');
  }
  toggleAuto(on = !this.autoOn, why = '', quiet = false, pick = null) {
    if (on && !this.autoOn && !pick) { const A = this.autoPaths(); if (A.blue && A.yellow) return this.autoChoose(); }
    this.autoPick = on ? pick : null;
    const R = on && this.autoPath();
    if (on && !R) { this.toast(this.dgGoal ? '🧭 후문던전에서는 자동 따라가기를 못 써요' : '🧭 따라갈 길이 없어요 · 주 퀘스트 노란 길이나 지도(M)에서 고른 파란 길이 있을 때 켜요'); on = false; }
    if (on === !!this.autoOn) return;
    this.autoOn = on; this.autoKind = R?.kind; this.autoEnd = null; this.player.auto = null; this.autoStuck = 0; this.autoChk = null; this.autoBlk = 0; this.autoPen = 0;
    if (on && this.player.seat) this.player.standUp();
    $('auto-btn')?.classList.toggle('on', on);
    if (!quiet) this.toast(on ? `🧭 ${R.kind === 'blue' ? '파란' : '노란'} 길 자동 따라가기 켬 · 뛰어서 가요 · G 로 끄기` : `🧭 자동 따라가기 끔${why ? ` (${why})` : ''}`);
  }
  autoTick(dt) {
    const p = this.player, R = this.autoPath(), mv = this.input.move();
    if (this.input.enabled && Math.hypot(mv.x, mv.y) > 0.3) return this.toggleAuto(false, '직접 움직임'); // 창을 보는 동안 친 글자는 빼고
    const x = p.pos.x, z = p.pos.z, E = this.autoEnd, near = !!E && Math.hypot(E[0] - x, E[1] - z) < 12;
    // 길이 없어졌으면 끈다 (도착해서 지워진 거면 원이 이미 '도착했어요'를 띄웠다). 새로 고른 파란 길은 이어서 따라간다
    if (!R || (R.kind !== this.autoKind && R.kind !== 'blue')) return this.toggleAuto(false, near ? '' : '길 안내가 끝남', near);
    if (R.kind !== this.autoKind) { this.autoKind = R.kind; this.toast('🧭 새로 고른 파란 길을 따라가요'); }
    const pts = R.pts;
    // 길 위에서 가장 가까운 점을 찾고, 거기서 길을 따라 3.5m 앞을 보고 걷는다
    let bi = 0, bt = 0, bd = Infinity;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], ex = bx - ax, ez = bz - az, LL = ex * ex + ez * ez || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / LL)), d = Math.hypot(x - ax - ex * t, z - az - ez * t);
      if (d < bd) { bd = d; bi = i; bt = t; }
    }
    const ahead = (need) => {
      let cx = pts[bi][0] + (pts[bi + 1][0] - pts[bi][0]) * bt, cz = pts[bi][1] + (pts[bi + 1][1] - pts[bi][1]) * bt;
      for (let i = bi + 1; i < pts.length && need > 0; i++) {
        const [qx, qz] = pts[i], seg = Math.hypot(qx - cx, qz - cz);
        if (seg >= need) { cx += (qx - cx) * need / seg; cz += (qz - cz) * need / seg; need = 0; } else { need -= seg; cx = qx; cz = qz; }
      }
      return [cx, cz];
    };
    const end = this.autoEnd = pts[pts.length - 1];
    if (Math.hypot(end[0] - x, end[1] - z) < 2.5) { p.auto = null; return this.toggleAuto(false, '도착'); }
    // 가는 쪽이 막혔으면 (계단 옆벽 모서리, 주차한 차, 볼라드 등): 덜 앞을 보고, 그래도 막히면 옆으로 비켜 간다
    //   (사용자 2026-12-09 "자동차나 이런 거에 막혀서 g 했을 때 못 가는 경우": 3.5m 앞을 곧장 보다 계단 입구 모서리를 미리 꺾어 옆벽 바깥으로 미끄러졌다).
    //   목적지 8m 안은 그대로 (문이 건물 안이면 벽 앞에서 멈춰 '도착')
    const Wd = this.world, pad = p.radius - 0.08, py = p.pos.y;
    let hitC = null; // 마지막으로 막은 것
    const free = ([tx, tz], [ox, oz] = [x, z]) => { // ox, oz 에서 tx, tz 까지 몸이 지나가나
      const n = Math.max(1, Math.ceil(Math.hypot(tx - ox, tz - oz) / 0.25));
      for (let s = 1; s <= n; s++) {
        const c = Wd.isBlocked(ox + (tx - ox) * s / n, oz + (tz - oz) * s / n, pad);
        if (c && !c.water && !(c.bottom !== undefined && py + 1.6 < c.bottom)) { hitC = c; return false; }
      }
      return true;
    };
    let [cx, cz] = ahead(3.5);
    this.autoSideT = (this.autoSideT || 0) - dt;
    const far = Math.hypot(end[0] - x, end[1] - z) > 8, blocked = far && !free([cx, cz]);
    this.autoBlk = blocked ? (this.autoBlk || 0) + dt : Math.max(0, (this.autoBlk || 0) - dt); // 비켜 가는 중인 시간 (떨기만 하는 것 잡기)
    if (blocked) {
      const q = [2, 1, 0.3].map((d) => ahead(d)).find((t) => free(t));
      if (q) [cx, cz] = q;
      else { // 옆으로 비켜 가기: 30도씩 돌려 1.5m 앞이 빈 쪽 (방금 비킨 쪽을 먼저)
        const a0 = Math.atan2(cz - z, cx - x), keep = this.autoSideT > 0 ? this.autoSide : 0;
        const order = keep ? [1, 2, 3, 4].map((k) => [keep, k]).concat([1, 2, 3, 4].map((k) => [-keep, k])) : [1, 2, 3, 4].flatMap((k) => [[1, k], [-1, k]]);
        for (const [sg, k] of order) {
          const a = a0 + sg * k * Math.PI / 6, tx = x + Math.cos(a) * 1.5, tz = z + Math.sin(a) * 1.5;
          if (free([tx, tz])) { cx = tx; cz = tz; this.autoSide = sg; this.autoSideT = 0.8; break; }
        }
      }
    }
    const dx = cx - x, dz = cz - z, L = Math.hypot(dx, dz) || 1;
    p.auto = [dx / L, dz / L];
    // 막힘: 1초마다 실제로 나아간 거리를 보고 0.8m 도 못 간 게 3번 이어지거나, 4초 넘게 비켜 가기만 하면 (제자리에서 떨기)
    //   → 길을 따라 앞 8m 안에서 몸이 못 지나가는 첫 곳을 길찾기에 '막힘'으로 알리고 바로 다시 찾는다 (route.js block). 세 번 해도 막히면 끈다
    const ck = this.autoChk ||= { x, z, t: 0 };
    if ((ck.t += dt) >= 1) { this.autoStuck = Math.hypot(x - ck.x, z - ck.z) < 0.8 ? (this.autoStuck || 0) + 1 : 0; Object.assign(ck, { x, z, t: 0 }); }
    if (far && (this.autoStuck >= 3 || this.autoBlk > 4) && (this.autoPen || 0) < 3 && this.router) {
      let b = null, q0 = ahead(0);
      for (let k = 1; k <= 16 && !b; k++) { const q = ahead(k * 0.5); if (!free(q, q0)) b = [(q[0] + q0[0]) / 2, (q[1] + q0[1]) / 2]; q0 = q; }
      if (!b) { hitC = null; free(ahead(3.5)); }
      this.router.block(...(b || ahead(3.5)), hitC);
      this.autoPen = (this.autoPen || 0) + 1; this.autoStuck = 0; this.autoBlk = 0; this.autoChk = null;
      this.routeTimer = 0; this.questRouteT = 0;
      this.toast('🧭 앞이 막혀 다른 길로 가요');
      return;
    }
    if (this.autoStuck >= 3 || this.autoBlk > 4) { p.auto = null; return this.toggleAuto(false, Math.hypot(end[0] - x, end[1] - z) < 12 ? '도착' : '앞이 막힘 · 조금 옮긴 뒤 G'); } // 목적지가 건물 안이면 벽 앞에서 멈춘다 = 도착
    // 카메라도 걷는 쪽으로 천천히 돈다 (마우스를 움직이는 동안은 그쪽이 먼저)
    const C = this.cam;
    if (C && !C.free && Math.abs(this.input.look?.dx || 0) < 0.5) { const want = p.heading + Math.PI, d = Math.atan2(Math.sin(want - C.yaw), Math.cos(want - C.yaw)); C.yaw += d * Math.min(1, dt * 1.6); }
  }

  // ---------------------------------------------------------- 목표 표시 기둥
  // 주 퀘스트는 노란 기둥·원 (beacon, ring), 서브 퀘스트·번개·지도에서 고른 곳은 파란 기둥·원 (beacon2, ring2). 같은 자리면 파란 원이 바깥을 두른다
  buildBeacon() {
    const make = (pillar, color, r0, r1) => {
      const geo = new THREE.CylinderGeometry(1.1, 1.1, 90, 16, 1, true);
      geo.translate(0, 45, 0);
      const B = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: pillar, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }));
      B.visible = false; this.scene.add(B);
      // 바닥 원: 가까이 가도 사라지지 않게 (사용자 2026-12-07 "가까이 가면 노란색 원이 없어지는 거 같은데 더 잘 보이게 계속 유지해줘")
      const rg = new THREE.RingGeometry(r0, r1, 48); rg.rotateX(-Math.PI / 2);
      const R = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, depthWrite: false, fog: false, toneMapped: false }));
      R.renderOrder = 2; R.visible = false; this.scene.add(R);
      return [B, R];
    };
    [this.beacon, this.ring] = make('#ffb547', '#ffc93c', 1.55, 2.05);
    [this.beacon2, this.ring2] = make('#4f9dff', '#3c8cff', 2.2, 2.65);
  }
  // 기둥·원 한 벌을 tg 에 (없으면 숨김). pillarMax: 기둥은 이 거리 안에서만 (후문던전: 멀리서 길을 알려 주지 않게)
  showMark(B, R, tg, pillarMax = Infinity) {
    if (!tg) { B.visible = R.visible = false; return; }
    const p = this.player.pos, near = Math.hypot(tg[0] - p.x, tg[1] - p.z), pulse = Math.sin(performance.now() / 300);
    B.visible = near > 2.5 && near < pillarMax; // 기둥은 가까이서도 옅게 남긴다
    B.position.set(tg[0], this.world.terrain.heightAt(tg[0], tg[1]), tg[1]);
    B.material.opacity = (0.22 + pulse * 0.08) * Math.min(1, Math.max(0.4, (near - 2.5) / 30));
    R.visible = !this.cineOpen;
    R.position.set(tg[0], this.world.groundAt(tg[0], tg[1], this.world.terrain.heightAt(tg[0], tg[1]) + 0.5) + 0.06, tg[1]);
    R.material.opacity = 0.62 + pulse * 0.18; R.scale.setScalar(1 + pulse * 0.04);
  }

  // ---------------------------------------------------------- 새로 시작, 불러오기, 저장
  newGame(name, collegeId, deptName) {
    const col = COLLEGES.find((c) => c.id === collegeId) || COLLEGES[0];
    const dept = col.depts.find((d) => d.name === deptName) || col.depts[0];
    const ci = COLLEGES.indexOf(col);
    const sid = `2026${String(ci + 10).padStart(2, '0')}${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`;
    this.s = {
      v: 2, name, sid, college: col.id, dept: dept.name,
      look: { shirt: col.color, pants: '#2d3440', hair: '#2e2420', hairStyle: 0, outer: 1, inner: '#f2f2f0', shoe: '#f2f2f0', bag: '#20262e' },
      lv: 1, xp: 0, xv: 2, money: 1000000, // 시작 돈 100만 원 (사용자 2026-12-09: 보상이 경험치뿐이라 MT·술자리 뒤 돈이 금방 0이 됐다)
      credits: 0, gp: 0, gc: 0, t: 10 * 60, // 입학식(11시) 전 부스를 둘러보는 아침 10시에 시작
      stamps: {}, quest: 0, inv: {}, cats: {}, daily: { day: -1, tasks: [], visited: [] }, flags: {},
      pos: null, riding: false, stats: { walk: 0, bike: 0, lectures: 0, meals: 0 }, graduated: false,
      tt: { term: 0, list: [], prev: null, hist: [] }, qv: 7, side: {}, bonds: {},
    };
    this.player.setLook(this.s.look);
    this.player.place(SPAWN[0], SPAWN[1], SPAWN[2]); // 대강당 앞 광장 (프롤로그 입학식, story_ceremony.js)
    this.cam.yaw = SPAWN[2] + Math.PI;
    this.save();
  }
  load() {
    const s = hasSave();
    if (!s) return false;
    this.s = migrate(s);
    for (const e of s.tt.list) e.since ??= this.day; // 시험 규칙(12-07) 전 저장: 불러온 날부터 출석을 센다
    if (s.tt.term !== this.term) this.closeTerm();
    this.player.setLook(s.look);
    if (s.pos) this.player.place(s.pos[0], s.pos[1], s.pos[2]);
    this.player.setRiding(!!s.riding);
    this.cam.yaw = (s.pos?.[2] ?? 0) + Math.PI;
    return true;
  }
  save() {
    if (!this.s) return;
    this.s.pos = [+this.player.pos.x.toFixed(2), +this.player.pos.z.toFixed(2), +this.player.heading.toFixed(3)];
    this.s.riding = this.player.riding;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.s)); } catch { /* 저장 공간 없음 */ }
  }
  start() {
    this.inCampus = undefined; // 지역 제목 카드 (checkZones): 시작한 자리에선 띄우지 않는다
    this.deptButtons();
    $('hud').classList.remove('hidden');
    if (this.input.isTouch) $('touch').classList.remove('hidden');
    this.rollDaily();
    this.fun.roll(true);
    this.refreshHUD();
    this.running = true;
    if (!this.input.isTouch) setTimeout(() => this.toast('🖱️ 게임 화면을 클릭하면 마우스로 방향을 돌려요 · Alt 둘러보기 · Esc 로 마우스 풀기'), 2500);
    if (this.s.name === '개발자') this.toast('🛠️ 개발자 모드: Enter = 주 퀘스트 건너뛰기');
    if (this.story.begin()) this.s.flags.welcomed = true; // 이야기 퀘스트가 첫 안내를 맡는다
    else if (this.s.quest === 0 && !this.s.flags.welcomed) {
      this.s.flags.welcomed = true;
      this.toast(`${this.s.name}님, 서울시립대에 오신 걸 환영해요!`, 'gold');
      setTimeout(() => this.toast('정문 앞 선배에게 가서 F를 눌러 말을 걸어 보세요'), 1400);
    }
  }
  // 내 학과 단추를 그 건물에 둔다 (게임을 시작할 때마다. 다른 학과로 새로 입학하면 옛 단추는 지운다): 우리 학과 사무실 (errands.js, 사용자 2026-12-10),
  //   1장 '학과 교수님께 인사' (story_freshman.js greetProf, 사용자 2026-12-10 "웅 그렇게 해줘"): 1장을 마치기 전, 아직 인사 안 했을 때만. 인사하면 다시 불러 치운다.
  //   장소의 actions 는 content.js PLACES 와 같은 배열이라 고치지 않고 새 배열로 바꾼다. card: 그 건물 F 창에 같이 보일 카드 (placeMenu)
  deptButtons() {
    const s = this.s, o = officeOf(this), add = (P, a) => { if (P) P.actions = [...P.actions, { ...a, dept: true }]; };
    for (const P of this.places) if (P.actions.some((a) => a.dept)) P.actions = P.actions.filter((a) => !a.dept);
    add(this.placeById[o.place], { type: 'deptoffice', label: `📁 ${o.dept} 사무실`, card: o.key });
    const G = s.did?.greetprof == null && s.quest <= MAIN_QUESTS.findIndex((q) => q.goal.story === 'freshman') && greetProf(this);
    if (G) add(G.P, { type: 'greetprof', label: `👋 ${G.n.name} 교수님께 인사드리기` });
  }

  // 처음 화면으로 (⚙️ 메뉴, 사용자 2026-12-04: "RPG 모드에서 메인화면으로 돌아갈 수 있는 기능"): 저장하고 게임을 멈춘 뒤
  // main.js 의 onExit 가 타이틀을 띄운다. 타이틀의 '이어하기'로 같은 자리에서 다시 시작한다. 길 안내는 끈다
  stop() {
    if (!this.running) return;
    this.save();
    this.running = false;
    this.forceCloseModal(); this.closeMap();
    if (this.dest || this.waypoint) this.clearDest();
    this.beacon.visible = this.ring.visible = this.beacon2.visible = this.ring2.visible = false;
    this.questLine.hide();
    this.fun.hideAll();
    for (const id of ['hud', 'touch', 'prompt']) $(id).classList.add('hidden');
    $('toasts').replaceChildren();
    this.onExit?.();
  }

  // ---------------------------------------------------------- 시간
  get day() { return Math.floor(this.s.t / 1440); }
  get minuteOfDay() { return this.s.t % 1440; }
  get hour() { return this.minuteOfDay / 60; }
  get term() { return Math.floor(this.day / TERM_DAYS); }
  get weekday() { return this.day % 7; }
  termText(term = this.term) { return `${2026 + Math.floor(term / 2)}년 ${term % 2 + 1}학기`; }
  advance(min) {
    const before = this.day, tb = this.term;
    this.s.t += min;
    if (this.day !== before) { this.rollDaily(); this.fun.roll(this.running); }
    if (this.term !== tb) this.closeTerm();
  }
  dateText() {
    const d = this.day, sem = Math.floor(d / TERM_DAYS), week = Math.floor((d % TERM_DAYS) / 7) + 1;
    const st = seasonState(d);
    return `${2026 + Math.floor(sem / 2)}년 ${sem % 2 + 1}학기 ${week}주차 ${DAYS[d % 7]} · ${SEASON_LABEL[st.season]}${st.snowing ? ' 눈' : st.raining ? ' 비' : ''}`;
  }
  timeText() {
    const m = Math.floor(this.minuteOfDay);
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  }

  // ---------------------------------------------------------- 매 프레임
  update(dt) {
    if (!this.running) return;
    if (this.hearts?.length) this.heartTick(dt);
    const s = this.s, p = this.player;
    const win = this.modalOpen || this.mapOpen || this.overlayOpen || this.cineOpen; // 창이 열려 있다. overlayOpen: 업데이트 내역 (changelog.js), cineOpen: 이야기 (story.js)
    // 자동 길 따라가기 중 지도(M)·단톡방(P)·가방(Tab)·시간표(T)·도장판(B)을 보는 동안은 멈추지 않고 계속 간다 (사용자 2026-12-09 "g를 켰을 땐 p, m 등등 눌러도 안 멈추게")
    const browse = win && this.autoOn && !this.cineOpen && (this.mapOpen || this.chat.on || (this.modalOpen && this.browseModal));
    const paused = win && !browse;
    this.achT = (this.achT || 0) + dt;
    if (this.achT > 2) { this.achT = 0; checkAchievements(this); } // 업적: 2초마다 기록 확인
    this.input.enabled = !win;
    if (!paused) {
      this.advance(dt * (s.rush ? 0.25 : s.commuteRun ? COMMUTE_RATE : 1.0)); // 현실 1초 = 게임 1분 (10분 연강 타임어택 중엔 4배 느리게: 쉬는 10분 = 40초, 등교 중엔 COMMUTE_RATE)
      if (s.commuteRun && (s.t >= s.commuteRun.until || this.zoneOf.get(s.commuteRun.place))) s.commuteRun = null; // 첫 수업 건물에 왔거나 수업 시작
      if (s.rush) this.rushTick();
      if (p.moved > 0 && p.moved < 5) {
        if (p.riding) { s.stats.bike += p.moved; this.emit('bike', p.moved); }
        else { s.stats.walk += p.moved; this.emit('walk', p.moved); }
      }
    }

    // 장소 판정은 0.2초마다
    this.zoneTimer -= dt;
    if (this.zoneTimer <= 0) { this.zoneTimer = 0.2; this.checkZones(); }
    this.fun.update(dt);
    this.giant.update(dt);
    $('aim').classList.toggle('off', win || this.photo.on);
    if (this.input.locked && !this.input.lockOK()) document.exitPointerLock(); // 창이 열리면 마우스를 풀어 단추를 누를 수 있게
    this.chat.update(dt);
    looTick(this, dt); // 밤 화장실: 강의 건물 앞에서 동기가 학생증을 빌린다 (campus_fun.js)
    hiddenTick(this, dt); // 배봉산 숨은 퀘스트 세 곳: 가까이 가면 발견 (baebong_hidden.js, 사용자 2026-12-10)
    bungeoTick(this, dt); // 추운 철 학생회관 앞 C.C.C 붕어빵 천막 (ccc_bungeo.js, 사용자 2026-12-10)
    raceTick(this, dt); // 따릉이 경주: 동기 따릉이·고리 (bike_race.js, 사용자 2026-12-10)
    this.kiosk.update(dt);
    sfx.update(this); // 발소리 (sfx.js)
    this.chatter.update(dt); // 지나가는 학생 한마디 (chatter.js)
    this.bgm.update(this); // 장면·대화 때 배경 음악 줄이기, 밤·대동제·시험 주 분위기 (bgm.js)

    // 단축키
    const k = (a, b) => this.input.consume(a) || (b && this.input.consume(b));
    if (this.photo.on) this.photo.keys(); // 사진기: 찍기·나가기
    else if (this.chat.on) this.chat.keys(); // 단톡방: 닫기, 번개 콜
    else if (!win) {
      if (this.s.name === '개발자' && k('enter')) { this.devQueued = true; if (this.story.busy) this.story.ff = true; } // 개발자 모드: 엔터 = 지금 주 퀘스트 건너뛰기
      if (k('f')) this.interact(); // 상호작용은 F 만 (배틀그라운드식, 사용자 2026-12-07)
      if (k('tap')) this.hand();
      if (k('c', 'ㅊ')) this.photo.open();
      if (k('p', 'ㅔ')) this.chat.open();
      if (k('m', 'ㅡ')) this.openMap();
      if (k('b', 'ㅠ')) this.browseOpen(() => this.openStamps(), 'b');
      if (k('tab')) this.browseOpen(() => this.openBag()); // 가방은 Tab (배틀그라운드 인벤토리)
      if (k('t', 'ㅅ')) this.browseOpen(() => this.openTimetable(), 't');
      if (k('q', 'ㅂ')) this.browseOpen(() => this.openQuestList(), 'q'); // 퀘스트 보기 (사용자 2026-12-09: 퀘스트 칸 접기·펼치기는 ▲ 클릭으로만)
      if (k('g', 'ㅎ')) this.toggleAuto(); // 자동 길 따라가기 켜고 끄기 (교수님·송윤 2026-12-08)
      if (k('v', 'ㅍ')) this.toggleFP(); // 1인칭 켜고 끄기 (사용자 2026-12-10)
      if (k('escape')) this.openSystem(); // 메뉴 (처음 화면으로, 저장, 계절 …)
    } else if (k('escape')) { this.closeModal(); this.closeMap(); }
    else if (this.modalOpen) {
      for (let i = 1; i <= 9; i++) if (k(String(i))) { const b = $('m-btns').children[i - 1]; if (b && !b.disabled) b.click(); }
      if (k(' ') || k('enter')) { const b = $('m-btns').querySelector('.btn.def'); if (b && !b.disabled) b.click(); } // 넘기기·확인은 Space·Enter 만
      else if (k('tab')) this.closeModal(); // Tab 으로 연 가방은 Tab 으로 닫는다
      else if (this.modalKey && k(this.modalKey)) this.closeModal(); // B·T·Q 로 연 창은 같은 키로 닫는다 (지도 M 처럼, 사용자 2026-12-10)
    } else if (this.mapOpen) {
      if (k('m', 'ㅡ')) this.closeMap();
      else if (k('+') || k('=')) this.mapZoomBy(1.5);
      else if (k('-') || k('_')) this.mapZoomBy(1 / 1.5);
      else if (k('0')) this.mapFitView('all');
    }

    // 개발자 모드: 이야기가 도는 중이면 빨리 감아 끝낸 뒤 건너뛴다 (사용자 2026-12-07 "엔터 눌러도 퀘스트 안 깨져": 대사 중 엔터는 대사 넘기기로만 쓰였다)
    if (this.devQueued && !this.story.busy && !this.cineOpen && !this.modalOpen) { this.devQueued = false; this.story.ff = false; this.devSkip(); }

    // 목표 기둥·원: 주 퀘스트 노랑, 서브 파랑 (둘이 함께 뜰 수 있다)
    // 후문던전 중 (uoslife.js startDungeon): 노란 기둥·길과 파란 길은 숨기고 후문 도착 원만 (기둥 빛은 80m 안에서만)
    // 연출 중엔 기둥·원·파란 길을 숨긴다 (노란 길은 아래에서 이미 숨긴다). 배봉산 정상 연출에서 파란 기둥이 서울 쪽을 가렸다 (사용자 2026-12-09)
    const dg = this.dgGoal, tg = dg ? null : this.targetPos(), cine = this.cineOpen;
    this.showMark(this.beacon, this.ring, cine ? null : tg);
    if (dg) { this.showMark(this.beacon2, this.ring2, cine ? null : dg, 80); this.routeLine.hide(); }
    else this.showMark(this.beacon2, this.ring2, cine ? null : this.waypoint);
    // 파란 길 (서브 퀘스트·번개·지도에서 고른 곳): 1초마다 지금 자리에서 다시 찾는다. 연출이 끝나면 바로 다시 그린다
    if (this.waypoint && !dg && !cine) {
      this.routeTimer -= dt;
      if (this.routeTimer <= 0) { this.routeTimer = 1; this.updateRoute(); }
      this.routeLine.tick(dt);
    } else if (cine) { this.routeLine.hide(); this.routeTimer = 0; }
    if (tg && !this.cineOpen && Math.hypot(tg[0] - p.pos.x, tg[1] - p.pos.z) > 10) {
      // 노란 길 = 주 퀘스트 (사용자 2026-12-07 "주 퀘스트는 길찾기가 자동으로, 바닥에 뜨게"): 서브 길이 켜져 있어도 늘 같이. 1.5초마다 다시 찾는다
      this.questRouteT = (this.questRouteT || 0) - dt;
      if (this.questRouteT <= 0) {
        this.questRouteT = 1.5;
        this.router ||= new Router(this.data, this.world);
        const r = this.questRoute = this.router.route(p.pos.x, p.pos.z, [tg], undefined, p.pos.y);
        if (r) this.questLine.set(r.pts); else this.questLine.hide();
      }
      this.questLine.tick(dt);
    } else { this.questLine.hide(); this.questRoute = null; this.questRouteT = 0; }
    // 자동 길 따라가기: 창·장면이 열리면 끈다. 지도·단톡방·가방·시간표·도장판은 보면서 계속 간다 (browse, 지도는 0.5초마다 다시 그려 내 자리를 옮긴다)
    if (this.autoOn) {
      if (paused || dg) this.toggleAuto(false, '', true);
      else this.autoTick(dt);
      if (browse && this.mapOpen && (this.mapDrawT = (this.mapDrawT || 0) - dt) <= 0) { this.mapDrawT = 0.5; this.mapRedraw(); }
    }

    this.hudTimer -= dt;
    if (this.hudTimer <= 0) { this.hudTimer = 0.25; this.checkQuest(); this.refreshHUD(); if (!win && !this.sideTick()) this.ringTick(); } // 기록으로 판정하는 퀘스트(test, parts)도 여기서
    this.miniTimer -= dt;
    if (this.miniTimer <= 0) { this.miniTimer = 1 / 20; this.drawMinimap(); }
    this.saveTimer -= dt;
    if (this.saveTimer <= 0) { this.saveTimer = 20; this.save(); }
    this.story.update(dt);
    this.tut.tick(dt);
    this.cine.update(dt);
    this.peakView.update();
  }

  checkZones() {
    const { x, z } = this.player.pos;
    let near = null, nearD = Infinity;
    const inside = [];
    for (const P of this.places) {
      const d = this.placeDist(P, x, z);
      const was = this.zoneOf.get(P.id);
      if (d <= 0 && !was) this.enterPlace(P);
      this.zoneOf.set(P.id, d <= 0);
      if (d <= 0 && P.actions.length) inside.push(P);
      if (d < nearD) { nearD = d; near = P; }
    }
    // 점 장소(가게 등)는 가장 가까운 한 곳만 (같은 자리에 겹친 간판은 같이), 건물·구역은 그 뒤에
    const pts = inside.filter((P) => P.point).map((P) => ({ P, d: Math.hypot(P.point[0] - x, P.point[1] - z) })).sort((a, b) => a.d - b.d);
    const p0 = pts[0]?.P;
    this.nearPlaces = [...pts.filter((o) => o.P === p0 || Math.hypot(o.P.point[0] - p0.point[0], o.P.point[1] - p0.point[1]) < 1).map((o) => o.P), ...inside.filter((P) => !P.point)];
    $('where').textContent = nearD <= 18 ? `${near.name}${nearD > 0 ? ' 근처' : ''}` : '';
    // 캠퍼스에 들어오면 (하루 처음) 위 가운데에 학교 이름과 날짜 카드 (지역 제목). 게임을 시작한 자리는 세지 않는다 (inCampus 가 처음엔 undefined)
    const inC = pointInPoly(x, z, this.data.campus);
    if (inC && this.inCampus === false && this.campusCardDay !== this.day) { this.campusCardDay = this.day; this.areaCard('서울시립대학교', this.dateText()); }
    this.inCampus = inC;

    // 상호작용 대상 고르기: 인물, 지나가는 사람, 고양이, 따릉이, 장소
    // 가장 가까운 것을 고른다. 장소는 거리 2m로 친다.
    let cur = null, best = Infinity;
    const offer = (d, max, c) => { if (d < max && d < best) { best = d; cur = c; } };
    // 주 퀘스트 노란 원 안(3m): 원이 기다리는 사람은 맨 먼저, 원이 장소면 지나가는 사람은 잡지 않는다
    //   (계단 아래 안준호보다 21세기관 메뉴가, 학생회관 고리 한가운데서 지나가는 사람이 먼저 잡혀 퀘스트가 막혔다. 번개·씨씨·빌넣 약속은 그대로 장소보다 먼저)
    const tg = this.targetPos(), ring = tg && Math.hypot(tg[0] - x, tg[1] - z) <= 3 ? this.ringGoal(tg) : null;
    const ringPlace = !!ring?.P && !ring.npc && this.nearPlaces.includes(ring.P);
    for (const pp of this.people.list) { const d = Math.hypot(pp.x - x, pp.z - z); offer(ring?.npc === pp.id ? 0.01 : d, 2.6, { kind: 'npc', ref: pp, text: `${pp.name}에게 말 걸기` }); }
    const ps = this.crowd?.nearest(x, z, 2.2);
    const pf = this.profs?.nearest(x, z, 2.4); // 학과 교수님 (professors.js)
    if (pf) offer(pf.d, 2.4, { kind: 'prof', ref: pf.n, text: `${pf.n.name} 교수님께 인사하기` });
    if (ps && !ringPlace) offer(ps.d, 2.2, { kind: 'passer', ref: ps.n, text: `${personTitle(ps.n.P)} (${ps.n.P.kind === 'prof' ? ps.n.P.pos : KIND_LABEL[ps.n.P.kind]})에게 말 걸기` });
    for (const c of this.cats.list) offer(Math.hypot(c.x - x, c.z - z), 1.8, { kind: 'cat', ref: c, text: `고양이 ${c.name}` });
    this.fun.offers(x, z, offer);
    for (const st of this.stations) offer(Math.hypot(st.x - x, st.z - z), 4.5, { kind: 'bike', ref: st, text: this.player.riding ? '따릉이 반납하기' : '따릉이 빌리기' });
    if (this.nearPlaces.length) offer(2, 3, { kind: 'place', ref: this.nearPlaces, text: this.nearPlaces.map((P) => P.name).join(', ') });
    const meet = this.chat?.zone(); // 콜 한 번개 가게 앞 (모이는 시각 앞뒤)
    if (meet) offer(1, 2, meet);
    const cc = ccZone(this); // 씨씨: 만나자고 한 시각에 그 장소 앞 (story_cc.js)
    if (cc) offer(1, 2, cc);
    const bill = this.sugang?.zone(); // 빌넣: 정원이 차서 놓친 과목 건물 앞 (수강신청 변경 기간)
    if (bill) offer(1.5, 2, bill);
    if (!this.player.seat && !this.player.riding) for (const st of this.world.seats || []) { // 벤치 앉기, 선베드 눕기 (장소보다 가까울 때)
      const d = Math.hypot(st.x - x, st.z - z);
      if (d < 1.3) offer(d * 0.9, 1.3, { kind: 'seat', ref: st, text: st.kind === 'lounger' ? '선베드에 눕기' : st.kind === 'chair' ? '의자에 앉기' : '벤치에 앉기' });
    }
    this.current = cur;
    const pr = $('prompt');
    if (cur && !this.modalOpen && !this.cineOpen) {
      pr.innerHTML = `<kbd>F</kbd>${esc(noEmoji(cur.text))}`;
      pr.classList.remove('hidden');
    } else pr.classList.add('hidden');
  }

  enterPlace(P) {
    const s = this.s;
    if (P.stamp && !s.stamps[P.id]) {
      s.stamps[P.id] = this.day + 1;
      const total = this.places.filter((p) => p.stamp).length;
      this.toast(`${P.icon} 도장 획득! ${P.name} (${Object.keys(s.stamps).length}/${total})`, 'gold');
      this.gainXP(15);
      this.checkQuest();
      this.save();
    }
    const d = s.daily;
    if (!d.visited.includes(P.id)) { d.visited.push(P.id); this.emit('visit', 1); }
  }

  // ---------------------------------------------------------- 벤치·선베드 (보수공사 '벤치 → 앉기 같은 행동 추가')
  // 벤치: 앉아서 쉰다. 움직이면 일어난다
  // 선베드(자주터): 누워서 1인칭으로 하늘을 본다. 구름과 해가 빠르게 흐르며 한 시간 반이 지난다. 밤에는 별
  sitOn(seat) {
    if (seat.kind === 'lounger') return this.lieOn(seat);
    this.player.sitDown(seat);
    this.toast(this.input.isTouch ? '🪑 앉았어요. 움직이면 일어나요' : '🪑 앉았어요. 움직이거나 Space 를 누르면 일어나요');
  }
  async lieOn(seat) {
    const D = this.cine, h0 = this.hour, MIN = 90;
    if (D.playing) return;
    D.begin();
    await D.fade(true, { ms: 500 });
    const y = seat.y + 0.62, back = -0.55; // 머리 자리: 등판 위 (지역 -z 쪽)
    const eye = new THREE.Vector3(seat.x + Math.sin(seat.rot) * back, y + 0.25, seat.z + Math.cos(seat.rot) * back);
    D.firstPerson(eye, { yaw: seat.rot, pitch: 0.95, yawR: 1.2, pitchR: [-0.7, 0.5] });
    await D.fade(false, { ms: 900 });
    await D.caption('잠깐 쉬어 가기', { sub: '선베드에 누워 하늘을 본다', ms: 1800 });
    await D.timeLapse(h0, h0 + MIN / 60, 6500);
    this.advance(MIN);
    await D.fade(true, { ms: 600 });
    D.end();
    this.player.pos.set(seat.x + Math.sin(seat.rot) * 1.75, seat.y, seat.z + Math.cos(seat.rot) * 1.75); // 발 쪽 앞 (옆은 붙은 선베드가 있을 수 있다, rest.js SUNBEDS)
    this.player.heading = seat.rot;
    await D.fade(false, { ms: 600 });
    this.toast(`☁️ 한숨 돌렸다 · ${MIN}분이 지났어요`, 'good');
    this.save();
  }

  // ---------------------------------------------------------- 상호작용
  interact() {
    const c = this.current;
    if (!c) return;
    if (c.kind === 'npc') this.talkTo(c.ref);
    else if (c.kind === 'prof') this.profs.talk(c.ref);
    else if (c.kind === 'passer') this.passerMenu(c.ref);
    else if (c.kind === 'cat') this.catMenu(c.ref);
    else if (c.kind === 'bike') this.bikeMenu(c.ref);
    else if (c.kind === 'fun') this.fun.interact(c.ref);
    else if (c.kind === 'seat') this.sitOn(c.ref);
    else if (c.kind === 'meet') this.chat.meet();
    else if (c.kind === 'cc') runCC(this);
    else if (c.kind === 'bill') this.sugang.beg(c.ref);
    else this.placeMenu(c.ref);
  }

  talkTo(pp) {
    if (this.story.talk(pp)) return; // 이야기 퀘스트 대사 (story.js)
    let i = 0;
    const lines = pp.talk;
    const step = () => {
      const last = i >= lines.length - 1;
      this.modal(pp.name, `<p><span class="speaker">${esc(pp.name)}</span>${esc(lines[i])}</p>`, [
        { label: last ? '고마워요' : '다음', cls: 'primary next', keep: !last, onClick: () => { if (last) { this.emit('talk', pp.id); this.npcGift(pp); } else { i++; step(); } } },
      ]);
    };
    step();
  }

  // 인물 선물 (content.js PEOPLE gift): 처음 말을 끝까지 들으면 한 번만 입금 (고상기 교수님 이스터에그)
  npcGift(pp) {
    const f = this.s.flags ||= {}, k = `gift_${pp.id}`;
    if (!pp.gift || f[k] != null) return;
    f[k] = this.day; this.s.money += pp.gift;
    this.refreshHUD(); this.save();
    this.toast(`💰 ${pp.name}이 ${pp.gift.toLocaleString('ko-KR')}원을 입금해 주셨어요!`, 'gold');
  }
  // 지나가는 사람(population.js): 신분, 학번, 오늘 일정을 보여 주고 인사할 수 있다
  passerMenu(n) {
    const P = n.P, cr = this.crowd, ck = cr.clockNow(), s = this.s;
    cr.pause(n, this.player.pos.x, this.player.pos.z, 12);
    const M = (s.metToday ||= { day: -1, ids: [] });
    if (M.day !== this.day) { M.day = this.day; M.ids = []; }
    const done = M.ids.includes(P.id);
    const role = P.kind === 'prof' ? P.pos : KIND_LABEL[P.kind];
    const hi = P.kind === 'prof' ? pick(['반가워요. 수업은 잘 듣고 있어요?', '안녕하세요. 질문 있으면 연구실로 와요.', '오늘 날씨 좋네요.'])
      : P.kind === 'staff' ? pick(['안녕하세요! 무슨 일로 오셨어요?', '안녕하세요. 좋은 하루 보내세요.'])
        : P.kind === 'exch' ? pick(['Hi! 안녕하세요!', '안녕하세요! 한국어 공부 중이에요.', 'Nice to meet you!'])
          : pick(['안녕하세요!', '앗, 안녕하세요!', '반가워요!', '혹시 같은 수업 듣지 않아요?']);
    const title = `${personTitle(P)} · ${role}`, info = profile(P, this.population, ck.day, ck.wd, Math.floor(ck.m), cr.walking(n));
    // 프로필 카드 (아이디어 2026-12-08): 왼쪽에 그 사람 얼굴 그림, 오른쪽에 신분·학번·지금 하는 일. 시간표 같은 긴 표는 카드 밑에
    let face = '';
    try { face = this.renderer && n.look ? portrait(this.renderer, n.look, P.id) : ''; } catch (e) { console.warn('portrait', e); }
    const k = info.indexOf('<p><details>'), top = k < 0 ? info : info.slice(0, k), rest = k < 0 ? '' : info.slice(k);
    const body = `<div class="pcard">${face ? `<img src="${face}" alt="${esc(personTitle(P))}">` : ''}<div class="pcard-info">${top}</div></div>${rest}`;
    this.modal(title, body, [
      { label: '인사하기', sub: done ? '오늘은 이미 인사했어요' : '경험치 +3', cls: 'primary', disabled: done, keep: true, onClick: () => {
        M.ids.push(P.id); this.gainXP(3);
        // 인사말은 작은 알림 대신 창 맨 위에 대사로 (사용자 2026-12-07 "행인과 말할 때도 좀 더 크게 대화창")
        this.modal(title, `<p class="say-line"><span class="speaker">${esc(personTitle(P))}</span>"${esc(hi)}"</p>${body}`, [{ label: '인사하기', sub: '오늘은 이미 인사했어요', disabled: true }]);
      } },
    ]);
  }

  catMenu(c) {
    const s = this.s;
    const st = s.cats[c.id] ||= { love: 0, petDay: -1 };
    if (!st.met) { st.met = true; this.toast(c.famous ? `🌟 시립대 스타 고양이 ${c.name}를 만났다! 도감에 등록` : `🐱 고양이 도감에 ${c.name} 등록!`, 'good'); }
    const hearts = '❤️'.repeat(Math.min(5, Math.floor(st.love / 2))) || '🤍';
    const canPet = st.petDay !== this.day, gk = c.id === 'geongong';
    this.modal(c.famous ? `⭐ 스타 고양이 ${c.name}` : `고양이 ${c.name}`, `<p>${esc(c.note)}</p><p class="muted small">친밀도 ${hearts}</p>`, [
      // 건공이는 하루 한 번 뒤에도 더 쓰다듬을 수 있고, 잇달아 세 번 쓰다듬으면 거인이 된다 (아이디어 2026-12-08, npc.js Cats.giant)
      { label: '쓰다듬기', sub: canPet ? '경험치 +15 · 하루 한 번' : gk ? '한 번 더 쓰다듬기' : '오늘은 이미 쓰다듬었어요', disabled: (!canPet && !gk) || !!c.giant, keep: gk, onClick: () => {
        const R = (this.petRun ||= { id: null, n: 0, t: 0 }), now = performance.now();
        if (R.id !== c.id || now - R.t > 60000) { R.id = c.id; R.n = 0; }
        R.n++; R.t = now;
        if (canPet) {
          st.love += 1; st.petDay = this.day; this.gainXP(15); this.emit('pet', 1); this.catHearts(c, 6);
          this.toast(`${c.name}가 눈을 지그시 감는다. 골골골… 경험치 +15`);
        } else if (gk && R.n < 3) { this.catHearts(c, 3); this.toast(R.n === 2 ? `${c.name}가 몸을 부르르 떤다… 뭔가 이상하다` : `${c.name}가 골골거린다`); }
        if (!gk) return;
        if (R.n >= 3) {
          R.n = 0; this.forceCloseModal();
          c.onBack = () => this.toast(`😺 펑! ${c.name}가 원래대로 작아졌다. …방금 뭐였지?`);
          this.cats.giant(c);
          this.toast(`😱 ${c.name}가 쑥쑥 커지더니… 두 발로 일어섰다!?`, 'gold');
          return;
        }
        this.catMenu(c); // 창을 다시 그려 단추 글을 바꾼다
      } },
      { label: '간식 주기', sub: s.inv.churu ? `고양이 간식 ${s.inv.churu}개 · 경험치 +25` : '편의점에서 살 수 있어요', disabled: !s.inv.churu, onClick: () => {
        s.inv.churu--; st.love += 3; this.gainXP(25); this.emit('pet', 1); this.catHearts(c, 9);
        this.toast(`${c.name}가 간식을 순식간에 먹어 치웠다! 경험치 +25`, 'good');
      } },
    ]);
  }

  // 고양이 머리 위로 하트 n 개가 흔들리며 떠올라 사라진다 (약 1.6초)
  catHearts(c, n) {
    const y0 = this.world.terrain.heightAt(c.x, c.z) + 0.5 * (c.scale || 1);
    this.hearts ||= [];
    for (let i = 0; i < n; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTexture(), transparent: true, depthWrite: false }));
      const k = 0.13 + Math.random() * 0.08;
      sp.scale.set(k, k, 1); sp.visible = false; sp.renderOrder = 5;
      this.scene.add(sp);
      this.hearts.push({ sp, k, x: c.x + (Math.random() - 0.5) * 0.4, z: c.z + (Math.random() - 0.5) * 0.4, y0, t: -i * 0.12, ph: Math.random() * 6, life: 1.4 + Math.random() * 0.4 });
    }
  }
  heartTick(dt) {
    this.hearts = this.hearts.filter((h) => {
      h.t += dt;
      if (h.t < 0) return true;
      if (h.t > h.life) { this.scene.remove(h.sp); h.sp.material.dispose(); return false; }
      const u = h.t / h.life, sp = h.sp;
      sp.visible = true;
      sp.position.set(h.x + Math.sin(h.ph + h.t * 5) * 0.08, h.y0 + h.t * 0.75, h.z);
      sp.scale.setScalar(h.k * Math.min(1, h.t * 6)); sp.scale.z = 1;
      sp.material.opacity = u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4;
      return true;
    });
  }

  bikeMenu(st) {
    const p = this.player, s = this.s;
    if (p.riding) {
      this.modal('따릉이 반납', `<p>${esc(st.name)} 정류장에 자전거를 세웠어요.</p>`, [
        { label: '반납하기', cls: 'primary', onClick: () => { p.setRiding(false); this.toast('반납 완료. 오늘도 안전하게!'); } },
      ]);
    } else {
      this.modal('따릉이 대여', `<p>${esc(st.name)} 정류장이에요. 자전거를 타면 훨씬 빨라요. 다른 정류장에서 반납할 수 있어요.</p>`, [
        { label: '1시간권 빌리기', sub: won(1000), cls: 'primary', disabled: s.money < 1000, onClick: () => {
          s.money -= 1000; p.setRiding(true); sfx.play('bikebell'); this.toast('🚲 출발! 반납은 아무 정류장에서나');
        } },
      ]);
    }
  }

  placeMenu(list) {
    const P = list[0], multi = list.length > 1;
    const btns = [...this.classButtons(list).map((b) => ({ ...b, type: 'class' })), ...list.flatMap((Q) => Q.actions.map((a) => {
      const b = this.actionButton(Q, a);
      if (multi && !b.label.startsWith(Q.icon)) b.label = `${Q.icon} ${b.label}`; // 이미 같은 아이콘으로 시작하면 두 번 붙이지 않는다 (QA 2026-12-09: 🍚 🍚 학생식당)
      b.type = a.type; b.place = Q.id;
      return b;
    })), ...this.shortcutButtons(list)];
    // 가게가 닫혀 있으면 열 때까지 기다리기 (사용자 2026-12-09 "열때까지 기다리기 넣을 까")
    const shut = btns.find((b) => b.shut)?.shut;
    if (shut) { const w = Math.ceil((shut[0] * 60 - this.minuteOfDay + 1440) % 1440); btns.push({ label: `⏩ ${fmtH(shut[0])}까지 기다리기`, sub: `${hm(w)} 동안 시간이 흘러요`, keep: true, disabled: this.cineOpen, onClick: () => { this.advance(w); this.save(); this.placeMenu(list); } }); }
    this.guideButtons(btns);
    const desc = P.stamp ? (this.s.stamps[P.id] ? '도장을 받은 명소예요.' : '명소예요. 들르면 도장을 받아요.') : '';
    const f = !multi && FOOD_SPOTS.find((o) => o.id === P.food), book = this.s.food || {};
    // 맨 위에 그 장소의 실제 사진·정보 (placeinfo.js placeMenuCard, 사용자 2026-12-08). 사진이 다른 건물 것이면 사진은 뺀다. 그 밑에 '알고 있나요?' 한 줄 (PLACE_KNOW)
    const own = list.flatMap((Q) => [].concat(Q.b || [])), blds = new Set(this.places.flatMap((Q) => [].concat(Q.b || [])));
    const card = placeMenuCard(list.flatMap((Q) => [...(PLACE_MENU_CARDS[Q.id] || []), ...Q.actions.flatMap((a) => a.card || [])]), (c) => own.length > 0 && blds.has(c.imgOf) && !own.includes(c.imgOf), [...new Set(list.flatMap((Q) => PLACE_KNOW[Q.id] || []))]);
    const food = f ? `${f.why ? `<p>💬 ${esc(f.why)}</p>` : ''}<p class="muted small">📍 ${esc(f.area)} · ${FOOD_TYPES[f.type]} · ${esc(f.kind)}${f.why ? ' · 에타 맛집 게시판에서 학생들이 꼽은 곳' : ''}<br>📒 맛집 수첩 ${Object.keys(book).length}/${FOOD_SPOTS.length}${book[f.id] ? ' · 수첩에 적은 집' : ' · 처음 먹으면 수첩에 적어요 (경험치 +15)'}</p>` : '';
    this.modal(multi ? list.map((Q) => `${Q.icon} ${Q.name}`).join('  ') : `${P.icon} ${P.name}`, `${card}${food}<p class="muted small">${desc} ${this.timeText()}, 가진 돈 ${won(this.s.money)}</p>`, btns,
      { bg: shopBg(P.id)?.bg }); // 가게면 그 가게 사진을 흐리게 깐다 (사용자 2026-12-09). 건물 창(학생회관 등)은 안의 카페 사진을 깔지 않는다
  }

  // F 창 퀘스트 단추 안내 (아이디어 2026-12-08 "퀘스트 할 때는 F 누르면 노란색으로 버튼을 감싸고 깜빡이게, 서브는 파란색"):
  //   지금 주 퀘스트를 나아가게 하는 단추는 노란 테가 깜빡이고, 수락한 서브 퀘스트의 단추는 파란 테가 깜빡인다. 못 누르는 단추는 그대로
  guideButtons(btns) {
    for (const b of btns) { const c = this.guideClass(b); if (c) b.cls = `${b.cls || ''} ${c}`.trim(); }
  }
  // 단추 하나의 안내 테: 'guide-main' 노랑 | 'guide-sub' 파랑 | ''. b.type = 그 단추가 하는 행동, b.guide = 그 단추 너머 창에서 할 행동들
  //   (사용자 2026-12-09 "등기 부치기 퀘스트에서 왜 버튼에 노란색 번쩍번쩍이 안 뜨는 거지? 다른 퀘스트도 점검": 대화창(modal)마다 이걸로 테를 두른다)
  guideClass(b) {
    const s = this.s;
    if (!s || b.disabled || (!b.type && !b.guide) || /\bguide-/.test(b.cls || '')) return '';
    const q = MAIN_QUESTS[s.quest], st = this.story?.step;
    const storyT = q?.target === 'story' && st?.on?.action ? RING_BTN[st.on.action] || st.on.action : null;
    const sq = SIDE_QUESTS.find((o) => o.id === s.sideOn && s.side?.[o.id] == null);
    const sideT = sq ? (sq.goal.action ? [RING_BTN[sq.goal.action] || sq.goal.action] : SIDE_BTN[sq.id] || []) : [];
    // 강의실에서 하는 주 퀘스트: 중간고사·기말고사 칸은 시험 단추, 1학년 수료·졸업은 수업 단추
    const col = q?.target === 'college' ? (q.id === 'midterm' ? 'exam' : 'class') : q?.goal.parts && this.questParts(q).find((o) => !o.done)?.at === 'college' ? 'exam' : null;
    const keys = b.guide || [];
    const main = (b.type === 'class' ? (!!b.cls?.includes('primary') || !!b.wait) && (col === 'class' || (col === 'exam' && b.exam) || this.mainTurn('class') || this.mainTurn('teampt') || storyT === 'class')
      : !!b.type && (this.mainTurn(b.type, b.place) || storyT === b.type)) || keys.some((t) => this.mainTurn(t) || storyT === t);
    const side = !main && (sideT.includes(b.type) || keys.some((t) => sideT.includes(t))); // 장소는 따지지 않는다 (첫 알바는 편의점도 서점도, 땀 흘리기는 웰니스도 운동장도)
    return main ? 'guide-main' : side ? 'guide-sub' : '';
  }
  // 오른쪽 아래 메뉴 단추도 깜빡인다 (사용자 2026-12-09 "가방 그림에 노란색 번쩍번쩍 띄우면서"): 그 창 안에 퀘스트 단추가 있을 때. refreshHUD 가 부른다
  menuGuide() {
    const s = this.s, M = (t) => this.mainTurn(t), allDone = s.tt.list.length > 0 && s.tt.list.every((e) => e.done), inv = this.chat?.invite?.();
    const want = {
      bag: M('nscholar') || M('bill') || M('major') || (this.term > 0 && M('vacation')) ? 'main' : s.sideOn === 'cc' && !s.cc ? 'sub' : '',
      tt: M('audit') || (allDone && (M('portal') || M('vacation'))) ? 'main' : '',
      chat: inv?.st === 'open' && (inv.main || inv.quest) ? (inv.main ? 'main' : 'sub') : '',
    };
    for (const [k, v] of Object.entries(want)) {
      const el = document.querySelector(`#menu-btns [data-open="${k}"]`);
      el?.classList.toggle('guide-main', v === 'main'); el?.classList.toggle('guide-sub', v === 'sub');
    }
  }

  // 동네 맛집에서 먹기. 처음 먹은 집은 맛집 수첩(s.food: 맛집 id → 처음 먹은 날 + 1)에 적는다. treat: 선배가 사 줌 (story_bobyak.js)
  eatFood(id, dish, { treat = false } = {}) {
    const s = this.s, f = FOOD_SPOTS.find((o) => o.id === id), m = f.menu.find((o) => o.name === dish) || f.menu[0];
    if (!treat) s.money -= m.price;
    this.advance(f.type === 'cafe' ? 20 : f.type === 'bar' ? 60 : 40);
    s.food ||= {};
    const first = !s.food[id];
    if (first) s.food[id] = this.day + 1;
    this.toast(`${m.icon || f.icon} ${m.name} ${f.type === 'bar' ? '짠!' : '냠냠!'}${treat ? ' (선배가 샀다)' : ''}`);
    if (first) { this.gainXP(15); setTimeout(() => this.toast(`📒 맛집 수첩에 ${f.name} 적음 (${Object.keys(s.food).length}/${FOOD_SPOTS.length}) · 경험치 +15`, 'gold'), 900); }
    // 서브 퀘스트 '카페 맛집 5곳' (사용자 2026-12-10 아이디어 "카페 맛집 찾기"): 새 카페를 적으면 다음 카페로 길 안내, 다섯 곳째면 동기가 단톡방에 한마디
    const nc = first && CAFES.has(id) ? cafeCount(s) : 0;
    if (nc === 5 && s.side?.cafe5 == null && s.chat) this.chat.queue(s.t + 2, this.chat.friend(), '요즘 동네 카페 도는 중이라며? 다음엔 나도 데려가 ☕');
    else if (nc && nc < 5 && s.sideOn === 'cafe5') { const d = this.sideDest(SIDE_QUESTS.find((o) => o.id === 'cafe5')); if (d) this.setDest(d); }
    this.emit('eat', 1); this.emit('food', 1); this.emit('action', { type: 'food', place: `food_${id}` });
    this.save();
  }

  // 시간표 수업: 지금 이 건물에서 내 수업이 열리면 출석, 다른 건물이면 알려 준다
  classButtons(list) {
    const s = this.s, wd = this.weekday, m = Math.floor(this.minuteOfDay), out = [];
    const placeOf = (b) => list.find((Q) => [].concat(Q.b || []).includes(b));
    const nc = this.nextClass(), wait = this.waitButton(nc, placeOf, list);
    // 주 퀘스트 '팀플' 차례면 발표 날·수업 시각 없이 그 수업 건물(강의실)에 가면 바로 발표 (사용자 2026-12-07 "강의실 가면 바로 발표하는 거로")
    const T0 = s.flags?.team, pe = T0 && !T0.done && this.mainQuest()?.id === 'teampt' && s.tt.list.find((o) => o.name === T0.course && !o.done), PQ = pe && placeOf(pe.b);
    if (PQ) {
      const x = pe.days.find((o) => o.d === wd) || pe.days[0];
      out.push({ label: `🎤 ${pe.name} 팀플 발표하기`, sub: `${pe.room} · 우리 조 차례`, cls: 'primary', disabled: this.cineOpen,
        onClick: async () => { await runTeamPT(this, pe, x); this.emit('action', { type: 'teampt', place: PQ.id }); this.emit('action', { type: 'class', place: PQ.id }); this.refreshHUD(); this.save(); } });
    }
    if (wd >= 5) return wait ? [wait, ...out] : out;
    const ex = examOf(this.day); // 8주차 중간고사, 16주차 기말고사: 그 주엔 수업 대신 시험 (exam.js)
    for (const e of s.tt.list) {
      if (e.done) continue;
      for (const x of e.days) {
        if (x.d !== wd) continue;
        if (ex) {
          if (e[ex] != null) continue;
          const Q = placeOf(e.b), K = EXAM[ex].name;
          if (m >= x.s - EARLY && m <= x.s + LATE) {
            if (Q) out.push({ label: `📝 ${e.name} ${K} 보기${m > x.s ? ' (지각)' : ''}`, sub: `${hm(x.s)}~${hm(x.s + x.dur)} · ${e.room}`, cls: 'primary', exam: true,
              onClick: () => this.takeExam(e, x, ex) });
            else out.push({ label: `📝 지금 ${e.name} ${K} 중`, sub: `${e.b} ${e.room}에서 봐요`, disabled: true });
          } else if (Q && x.s > m && x.s - m <= 120 && !(wait && nc.x === x)) out.push({ label: `🕘 ${hm(x.s)} ${e.name} ${K}`, sub: `${EARLY}분 전부터 들어갈 수 있어요 · ${e.room}`, disabled: true });
          continue;
        }
        const Q = placeOf(e.b), held = heldOf(e, this.day, m), info = `${hm(x.s)}~${hm(x.s + x.dur)} · ${e.room} · ${held ? `출석 ${e.att}/${held}` : '첫 수업'}`; // 아직 연 수업이 없으면 '출석 0/0' 대신
        const went = e.last === `${this.day}:${x.s}`, T = s.flags?.team;
        if (PQ && e === pe) continue; // 위에서 발표 단추를 이미 넣었다
        // 팀플 발표 날 (story_team.js): 출석 대신 발표 (발표하면 출석으로 친다)
        if (T && !T.done && T.day === this.day && T.course === e.name && Q && !went && m >= x.s - EARLY && m <= x.s + LATE) {
          out.push({ label: `🎤 ${e.name} 팀플 발표하기`, sub: `${info} · 우리 조 차례`, cls: 'primary', disabled: this.cineOpen,
            onClick: async () => { await runTeamPT(this, e, x); this.emit('action', { type: 'teampt', place: Q.id }); this.emit('action', { type: 'class', place: Q.id }); this.refreshHUD(); this.save(); } });
          continue;
        }
        if (m >= x.s - EARLY && m <= x.s + LATE) {
          if (Q) out.push({ label: `📗 ${e.name} 출석하기${m > x.s ? ' (지각)' : ''}`, sub: went ? '이번 수업은 출석했어요' : info, cls: 'primary', keep: true,
            disabled: went, onClick: () => this.lecture(Q, e.subj, e.name, e.cat === 'major', { e, x }) });
          else if (!went) out.push({ label: `📗 지금 ${e.name} 수업 중`, sub: `${e.b} ${e.room}에서 해요`, disabled: true });
        } else if (Q && x.s > m && x.s - m <= 120 && !(wait && nc.x === x)) out.push({ label: `🕘 ${hm(x.s)} ${e.name}`, sub: `${EARLY}분 전부터 출석할 수 있어요 · ${e.room}`, disabled: true });
      }
    }
    if (wait) out.push(wait);
    return out;
  }
  // 다음 수업 건물에 왔는데 아직 이르면: 출석할 수 있는 때(시작 EARLY 분 전)까지 시간을 넘긴다.
  // 시험 주에 이미 시험을 본 과목 자리면 넘기지 않는다
  waitButton(nc, placeOf, list) {
    if (!nc || !placeOf(nc.e.b)) return null;
    const s = this.s, { e, x, off } = nc, day = this.day + off, at = day * 1440 + x.s - EARLY, ex = examOf(day);
    if (at <= s.t || (ex && e[ex] != null)) return null;
    const when = off === 0 ? '' : off === 1 ? '내일 ' : `${WEEKDAYS[x.d]}요일 `;
    return { label: `⏩ ${when}${hm(x.s)} ${e.name}${ex ? ` ${EXAM[ex].name}` : ''}까지 기다리기`, sub: `${when}${hm(x.s - EARLY)}까지 시간이 흘러요`,
      wait: true, exam: !!ex, keep: true, disabled: this.cineOpen, onClick: () => { // 주 퀘스트 수업·시험이면 노란 테 (guideClass. QA 2026-12-09: 기다린 뒤에야 노랬다). primary 가 아니라 노란 원이 저절로 누르지는 않는다
        this.advance(at - s.t);
        this.save();
        this.placeMenu(list);
      } };
  }

  // 시험 퀘스트인데 아직 시험 주 전이면 { kind, week, now } (사용자 2026-12-08 테스터 피드백 "중간고사 퀘스트가 안 깨져 … 퀴즈 15번 푼 거 같은데":
  //   노란 원이 다음 수업을 자동으로 시작해서 8주차 전엔 수업 퀴즈만 되풀이됐다)
  examWait() {
    const s = this.s, q = MAIN_QUESTS[s.quest], now = Math.floor((this.day % TERM_DAYS) / 7) + 1;
    if (!q || !s.tt.list.some((e) => !e.done)) return null;
    const kind = q.id === 'midterm' ? 'mid' : q.id === 'termend' && !this.questParts(q)[0].done ? 'fin' : null;
    return kind && now < EXAM[kind].week ? { kind, week: EXAM[kind].week, now } : null;
  }
  // 노란 원(다음 수업 건물)에 오면: 시험 주로 넘어가기 / 지금 수업 듣기
  examSkip(P) {
    const w = this.examWait(), K = EXAM[w.kind].name;
    const cls = this.classButtons([P]).find((b) => b.cls === 'primary' && !b.disabled);
    this.modal(`📝 ${K}는 ${w.week}주차예요`, `<p>지금은 ${w.now}주차예요. ${K}는 ${w.week}주차 수업 시간에 그 강의실에서 봐요.</p>`
      + `<p>시험 주까지 수업을 계속 들어도 되고, 바로 ${w.week}주차로 넘어가도 돼요. 넘어가면 그동안 수업은 모두 출석한 것으로 쳐요.</p>`
      + '<p class="muted small">시험 전에 도서관에서 공부하면 점수가 올라요.</p>',
      [{ label: `⏩ ${w.week}주차 ${K} 주로 넘어가기`, cls: 'primary nokey', type: 'class', exam: true, onClick: () => this.skipToExam(w.kind) }, // 시험 퀘스트 노란 테 (guideClass). nokey: 몇 주를 건너뛰니 Space·Enter 로는 안 눌린다 (사용자 2026-12-09 팀플 발표 대사를 넘기던 Space 가 발표 뒤 저절로 뜬 이 창을 눌러 8주차로 건너뜀)
        ...(cls ? [{ label: cls.label, sub: cls.sub, onClick: cls.onClick }] : []), { label: '닫기' }]);
  }
  // 시험 주 월요일 아침 8시로. 건너뛴 수업은 출석으로 치고 수업 퀴즈는 지금까지 평균 점수로 (처음이면 3점 중 2점)
  skipToExam(kind) {
    const s = this.s, T = Math.floor(this.day / TERM_DAYS) * TERM_DAYS + (EXAM[kind].week - 1) * 7;
    if (T <= this.day) return;
    for (const e of s.tt.list) {
      if (e.done) continue;
      const add = heldOf(e, T, 0) - heldOf(e, this.day, this.minuteOfDay);
      if (add <= 0) continue;
      const avg = e.att ? e.pts / e.att : 2;
      e.att += add; e.pts += Math.round(avg * add);
    }
    this.advance(T * 1440 + 8 * 60 - s.t); // 타던 따릉이는 그대로 (기다리기도 같다. 반납은 정류장·집에 가기·잠자기·다음 학기만. 사용자 2026-12-09 "자전거 없어진다" 두 번)
    this.toast(`⏩ ${EXAM[kind].week}주차 ${EXAM[kind].name} 주로 넘어왔어요 · 그동안 수업은 출석으로 쳤어요`, 'good');
    this.refreshHUD(); this.save();
  }
  // 중간·기말고사 (exam.js): 강의실 세트에서 시험 → 점수. 기말고사를 보면 성적이 나온다
  async takeExam(e, x, kind) {
    e.last = `${this.day}:${x.s}`;
    const { score } = await runExam(this, e, x, kind);
    e[kind] = score;
    this.gainXP(this.boost(Math.round((20 + score / 4) * LESSON_XP)));
    this.emit('action', { type: 'exam', kind });
    if (kind === 'fin') {
      this.finishCourse(e);
      // 마지막 기말고사: 성적 카드를 닫으면 포털 성적 조회, 단톡방엔 종강총회 (story_end.js)
      if (termDone(this)) { jongInvite(this); const iv = setInterval(() => { if (!this.modalOpen && !this.cineOpen) { clearInterval(iv); openPortal(this); } }, 300); }
    }
    else this.toast(`📝 ${e.name} 중간고사 ${score}점 · 기말고사는 ${EXAM.fin.week}주차예요`, score >= 70 ? 'good' : '');
    this.refreshHUD(); this.save();
  }
  // 한 과목 성적을 낸다 (기말고사 뒤, 또는 학기가 끝날 때 못 본 과목)
  finishCourse(e, { quiet = false, day = this.day } = {}) {
    const s = this.s, y0 = this.catalog.yearOf(s);
    const held = heldOf(e, day, 1440), r = gradeOfCourse(e, held);
    e.done = true; e.grade = r.grade; e.gpts = r.pts; e.total = Math.round(r.total);
    s.tt.finDay = Math.max(s.tt.finDay || 0, day); // 성적 정정 기간의 시작 (story_end.js 성적 확인 메일)
    const old = e.re && this.oldGrade(e.code);
    if (old) dropOld(this, old);
    s.gp += r.pts * e.cr; s.gc += e.cr;
    if (r.grade !== 'F') s.credits += e.cr;
    s.tt.hist.push({ term: s.tt.term, code: e.code, name: e.name, cr: e.cr, grade: r.grade, kind: e.kind }); // kind: 졸업사정(uoslife.js)에서 교양·전공 학점을 나눈다
    if (quiet) return;
    const rows = [['출석', `${e.att} / ${held}`], ['중간고사', e.mid != null ? `${e.mid}점` : '못 봄'], ['기말고사', e.fin != null ? `${e.fin}점` : '못 봄'], ['총점', `${e.total} / 100`]];
    this.modal('📊 성적이 나왔어요', `<div class="grade">${r.grade}</div><p style="text-align:center"><b>${esc(e.name)}</b> ${e.cr}학점</p>`
      + `<table class="kv">${rows.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('')}</table>`
      + (old ? `<p class="muted small" style="text-align:center">재수강 · 지난 성적 ${old.grade}은 지웠어요</p>` : '')
      + (r.grade !== 'F' ? `<p>🎉 이수! 지금까지 ${s.credits}학점.</p>` : `<p>성적 F${r.why ? ` (${r.why})` : ''}. 학점을 받지 못했어요.</p>`), [{ label: '확인', cls: 'primary next' }]);
    const y1 = this.catalog.yearOf(s);
    if (y1 > y0) setTimeout(() => this.toast(`🎉 ${y1}학년이 되었어요! (졸업 학점의 ${y1 - 1}/${this.catalog.gradCredits(s) > 140 ? 5 : 4} 이수)`, 'gold'), 600);
  }

  // 이 건물에서 지금 열리는 실제 교과목 하나 (청강용, 모든 학과의 가상 시간표에서)
  auditCourse(P, k = 0) { // k: 그 건물 청강 단추 순번
    const term = this.term;
    if (this._aud?.term !== term) {
      const by = {};
      const semBit = term % 2 === 0 ? 1 : 2;
      for (const [dn, D] of Object.entries(this.catalog.data.depts)) {
        for (const c of D.courses) if (c[4] & semBit) { const x = this.catalog.section(c, 'major', term, 1, dn, null); (by[x.b] ||= []).push(x); }
      }
      for (const g of this.catalog.data.general) if (g[4] & semBit) { const x = this.catalog.section(g, 'general', term, 1, null, null); (by[x.b] ||= []).push(x); }
      this._aud = { term, by };
    }
    const wd = this.weekday, m = this.minuteOfDay;
    const now = [].concat(P.b || []).flatMap((b) => this._aud.by[b] || []).filter((x) => x.days.some((d) => d.d === wd && m >= d.s && m < d.s + d.dur));
    return now.length > k ? now[(this.day + Math.floor(m / 75) + k) % now.length] : null;
  }

  actionButton(P, a) {
    const s = this.s, h = this.hour;
    const majors = deptOf(s).subjects;
    switch (a.type) {
      case 'lecture': { // 청강: 학점 없이 경험치만. 청강 단추가 둘이면 서로 다른 강의 (QA 2026-12-09: 21세기관에 같은 이름이 두 번)
        const real = wdOK(this.weekday) && this.auditCourse(P, P.actions.filter((o) => o.type === 'lecture').indexOf(a));
        const sub = SUBJECTS[a.subject];
        const course = real ? real.name : sub.courses[(this.day + P.id.length) % sub.courses.length];
        const subj = real ? real.subj : a.subject;
        const major = majors.includes(subj);
        const open = h >= 9 && h < 18;
        return { label: `${course} 청강하기${major ? ' (전공 분야)' : ''}`, sub: open ? `${real ? (real.dept || real.area) + ' · ' : ''}75분, 학점 없음` : '수업 시간 09~18시',
          disabled: !open, onClick: () => this.lecture(P, subj, course, major, null), keep: true };
      }
      case 'study': { // 열람실 06~24시 (중앙도서관 이용 안내, 좌석 발권기 kiosk.js 와 같게)
        const open = h >= 6;
        return { label: a.label, sub: open ? '2시간' : '열람실 06~24시', disabled: !open, onClick: async () => {
          const r = await runStudy(this, P); // 열람실 안 (facility.js): 자리 → 2시간 동안 뜨는 알림 여섯 개 (딴짓은 치우고 중요한 알림은 확인)
          if (!r) return;
          const all = r.focus >= r.of;
          this.advance(120);
          (s.studyLog ||= []).push(this.day); if (s.studyLog.length > 20) s.studyLog.shift(); // 시험 준비 (exam.js prepOf: 시험 전 7일 공부 횟수)
          const burst = Math.random() < 0.15;
          this.gainXP(this.boost((burst ? 70 : 35) + (s.inv.pen ? 10 : 0) + (this.kiosk.seat() ? 10 : 0) + (all ? 10 : 0))); // 발권한 내 자리가 있으면 +10, 알림을 다 맞게 처리하면 +10
          this.toast(burst ? '집중력 폭발! 경험치 두 배' : all ? '딴짓 하나 없이 두 시간 집중! 경험치 +10' : '두 시간 동안 공부했다.', burst || all ? 'gold' : '');
          this.emit('study', 1); this.emit('action', { type: 'study', place: P.id }); this.refreshHUD(); this.save();
        } };
      }
      case 'mt': { // 총MT (story_mt.js): 회기역에서 출발 → 상봉역 경춘선 승강장. 날짜·시각 없이 주 퀘스트 차례부터 (evOpen)
        const open = this.evOpen('mt');
        return { label: a.label, sub: !open ? '주 퀘스트 차례가 오면 열려요' : `회비 ₩${MT.fee.toLocaleString('ko-KR')} · 다음 날 낮에 돌아와요`,
          disabled: !open || this.cineOpen, onClick: async () => { await runMT(this); this.emit('action', { type: 'mt' }); this.refreshHUD(); this.save(); } };
      }
      case 'cert': // 무인 증명서 발급기 (errands.js): 24시간
        return { label: a.label, sub: `재학·성적증명서 한 통 ₩${CERT_FEE} · 24시간`, disabled: s.money < CERT_FEE, onClick: () => openCert(this, a.where || P.name) };
      case 'notices': // 학교 공지 게시판 (notices.js): 실제 누리집 공지, 매일 아침 새로
        return { label: a.label, sub: '실제 학교 누리집 학사·일반공지 · 매일 아침 새로', onClick: () => openNotices(this) };
      case 'ttedit': { // PC방 시간표 창 (수강신청·정정은 PC방에서만): 과목 목록에서 직접 담기, 추천 시간표, 빼기
        const n = s.tt.list.length;
        return { label: n ? '🗓️ 시간표 고치기 (수강 정정)' : '🗓️ 과목 목록에서 직접 담기', sub: n ? `이번 학기 ${n}과목 · 담기·빼기` : '추천 시간표로 한 번에 채울 수도 있어요', onClick: () => this.openTimetable(n ? 'reg' : 'grid') };
      }
      case 'post': { // 우편취급국 (errands.js): 평일 09~18시
        const open = postOpen(this);
        return { label: a.label, sub: open ? '편지 ₩500 · 등기 ₩2,900 · 소포 ₩2,700부터' : '평일 09:00~18:00에 열어요', disabled: !open, keep: true, onClick: () => openPost(this) };
      }
      case 'deptoffice': return officeAction(this, P, a); // 우리 학과 사무실 (errands.js, 사용자 2026-12-10): 학과마다 다른 건물 (deptButtons)
      case 'greetprof': { // 1장 '학과 교수님께 인사' (사용자 2026-12-10 "웅 그렇게 해줘"): 교수님 연구실 장면 (story_greet.js). 시간 조건 없이 (주 퀘스트는 놓침 없이)
        const G = greetProf(this);
        return { label: a.label, sub: `${G.where} 연구실 · 첫인사`, disabled: this.cineOpen, onClick: async () => {
          if (!(await runGreet(this, G.n, G.where))) return;
          this.emit('action', { type: 'greetprof', place: P.id }); // 이야기 단계가 끝난다 (s.did.greetprof 도 적힌다)
          this.deptButtons(); this.refreshHUD(); this.save();
        } };
      }
      case 'scholar': { // 학생서비스센터 장학 창구: 평일 09~18시, 증명서를 뗀 뒤
        const open = this.mainTurn('scholar') || (this.weekday < 5 && h >= 9 && h < 18);
        return { label: a.label, sub: !open ? '평일 09:00~18:00에 열어요' : s.flags.cert ? '외부 장학 신청서 내기 · 10분' : '먼저 무인 증명서 발급기에서 재학증명서를 떼 오세요',
          disabled: !open || !s.flags.cert, onClick: async () => {
            if (!(await runScholar(this, P))) return; // 창구 (facility.js): 신청서·재학증명서·통장 사본 내기 → 접수 도장
            this.advance(10);
            this.toast('🎓 장학 신청서를 냈어요. "결과는 문자로 알려 드려요"', 'good');
            this.emit('action', { type: 'scholar', place: P.id }); this.refreshHUD(); this.save();
          } };
      }
      case 'clinic': case 'career': case 'lounge': case 'dormlife': case 'snackline': case 'ithelp': return lifeAction(this, P, a); // uoslife.js
      case 'drillbus': return drillAction(this, P, a); // 학생예비군 버스 (story_army.js)
      case 'rooms': return roomsAction(this, P, a); // 학생회관 과방·동아리방 (story_club.js)
      case 'jjajang': { // 짜장면 배달 (story_jjajang.js): 동기가 있어야. 시간 조건은 뺐다 (사용자 2026-12-07 "시간 조건 있는 것들 걍 없애줘")
        const open = true;
        return { label: a.label, sub: !s.chat ? '동기들과 친해지면 열려요' : !open ? '배달 11:00~21:30' : `${JJAJANG.price.toLocaleString('ko-KR')}원 (1/n) · 1시간`,
          disabled: !s.chat || !open || s.money < JJAJANG.price || this.cineOpen, onClick: () => runJjajang(this) };
      }
      case 'dungeon': return { label: a.label, sub: s.flags.backgate ? `공략 ${s.flags.backgate}번 · 다시 도전` : '미니맵 없이 회기역에서 4분 안에 후문 찾아가기', disabled: this.cineOpen, onClick: () => startDungeon(this) };
      case 'convjob': { // 편의점 알바 (story_conv.js): 4시간, 시간 조건 없이. 처음 한 번은 장면
        const open = true;
        return { label: a.label, sub: `+${won(convPay())} (시급 ${won(CONV.wage)})${s.flags.conv ? '' : ' · 첫 출근'}`, disabled: !open || this.cineOpen,
          onClick: async () => { if (s.flags.conv) quickConvJob(this); else await runConvJob(this); this.emit('action', { type: 'convjob', place: P.id }); this.refreshHUD(); this.save(); } };
      }
      case 'pool': { // 당구 내기 (story_pool.js): 동기 한 명, 시간 조건 없이
        const open = true;
        return { label: a.label, sub: !s.chat ? '동기 단톡방이 생기면 같이 칠 수 있어요' : open ? `1시간 · 지면 음료수 ${won(POOL.bet)}` : '오후 1시부터 열어요', disabled: !open || this.cineOpen || !s.chat,
          onClick: async () => { if (!await runPool(this)) return; this.emit('action', { type: 'pool', place: P.id }); this.refreshHUD(); this.save(); } }; // ✕·Esc 로 그만두면 아무것도 바뀌지 않는다
      }
      case 'tennis': case 'freethrow': { // 코트 미니게임 (court_games.js, 아이디어 2026-12-08): 화면을 바꿔 직접 친다. ✕·Esc 로 그만두면 아무것도 바뀌지 않는다
        const ten = a.type === 'tennis';
        return { label: a.label, sub: ten ? '1시간 · ← → 이동, Space 치기 · 3점 먼저' : '1시간 · 공을 위로 밀어 던지기 · 다섯 번씩',
          disabled: this.cineOpen, onClick: async () => {
            const r = ten ? await runTennis(this, P) : await runFreeThrow(this, P);
            if (!r) return;
            this.advance(60);
            this.story.bond(Object.fromEntries((r.mates || [r.mate]).map((id) => [id, 1])));
            const xp = ten ? 15 + r.score[0] * 5 + (r.win ? 15 : 0) : 15 + r.made * 4 + (r.best ? 15 : 0);
            this.gainXP(this.boost ? this.boost(xp) : xp);
            this.toast(ten ? (r.win ? `🎾 테니스 승리! (${r.score[0]}:${r.score[1]})` : `🎾 아깝게 졌다 (${r.score[0]}:${r.score[1]}) · 다음엔 이긴다`) : r.best ? `🏆 자유투 왕! ${r.made}/5` : `🏀 자유투 ${r.made}/5`, (ten ? r.win : r.best) ? 'gold' : '');
            this.emit('action', { type: a.type, place: P.id });
            this.refreshHUD(); this.save();
          } };
      }
      case 'troika': { // 트로이카 (story_troika.js): 회기역. 날짜·시각 없이 주 퀘스트 차례부터 (evOpen), 하루 한 번
        const open = this.evOpen('troika'), did = s.flags.troika === this.day;
        return { label: a.label, sub: did ? '오늘 트로이카에 다녀왔어요' : !open ? '주 퀘스트 차례가 오면 열려요' : '회기역 앞 거리 · 세 학교 응원 대결',
          disabled: !open || did || this.cineOpen, onClick: async () => { s.flags.troika = this.day; await runTroika(this); this.emit('action', { type: 'troika', place: P.id }); this.refreshHUD(); this.save(); } };
      }
      case 'fest': { // 대동제 마지막 밤 자연과학관 앞 공연 (story_fest.js). 날짜·시각 없이 주 퀘스트 차례부터 (evOpen), 하루 한 번
        const open = this.evOpen('fest'), did = s.flags.fest === this.day;
        return { label: a.label, sub: did ? '공연을 봤어요' : !open ? '주 퀘스트 차례가 오면 열려요' : `초대 가수 ${FEST.star}`,
          disabled: !open || did || this.cineOpen, onClick: async () => { s.flags.fest = this.day; await runFest(this); this.emit('action', { type: 'fest', place: P.id }); this.refreshHUD(); this.save(); } };
      }
      case 'jeonnong': { // 전농체전 축구 (story_sports.js): 대운동장. 날짜·시각 없이 주 퀘스트 차례부터 (evOpen), 하루 한 번
        const open = this.evOpen('jeonnong'), did = s.flags.jeonnong === this.day;
        return { label: a.label, sub: did ? '오늘 경기는 끝났어요' : !open ? '주 퀘스트 차례가 오면 열려요' : '8강부터 결승까지',
          disabled: !open || did || this.cineOpen, onClick: async () => { s.flags.jeonnong = this.day; await runJeonnong(this); this.emit('action', { type: 'jeonnong', place: P.id }); this.refreshHUD(); this.save(); } };
      }
      case 'volley': { // 동아리 배구 (story_volley.js): JUMP 회원만, 요일·시각 조건 없이 (사용자 2026-12-07)
        const mine = this.fun.club()?.id === VOLLEY.club, open = true, did = s.flags.volley === this.day;
        return { label: a.label, sub: !mine ? '동아리 박람회에서 JUMP(중앙 배구 동아리)에 들면 할 수 있어요' : did ? '오늘 운동은 끝났어요' : '6대6 미니 게임',
          disabled: !mine || !open || did || this.cineOpen, onClick: async () => { s.flags.volley = this.day; await runVolley(this); this.emit('action', { type: 'volley', place: P.id }); this.refreshHUD(); this.save(); } };
      }
      case 'teammeet': { // 팀플 스터디룸 회의 (story_team.js): 1장 팀플 조를 짠 뒤 3~7주차 10~21시. 스터디룸 예약 화면부터 (facility.js runStudyRoom, 사용자 2026-12-10 요청)
        const m = meetState(this);
        return { label: a.label, sub: m.ok ? `${m.e.name} 팀플 · 스터디룸 예약부터 · 발표 날을 정해요` : m.why, disabled: !m.ok || this.cineOpen,
          onClick: async () => { if (!(await runTeamMeet(this, m.e))) return; this.emit('action', { type: 'teammeet', place: P.id }); this.refreshHUD(); this.save(); } }; // 예약 화면을 ✕·Esc 로 닫으면 아무것도 바뀌지 않는다
      }
      case 'allnight': { // 시험 전날 밤샘 (exam.js runAllNight): 다음 날 시험이 있는 밤 9시~새벽 3시
        const next = this.minuteOfDay < 6 * 60 ? this.day : this.day + 1, ex = examOf(next), wdN = next % 7;
        const due = ex && wdN < 5 && s.tt.list.some((e) => !e.done && e[ex] == null && e.days.some((x) => x.d === wdN));
        const open = h >= 21 || h < 3, did = s.allnight === next;
        return { label: a.label, sub: !due ? '다음 날 시험이 있는 밤에만 할 수 있어요' : did ? '오늘 밤은 이미 새웠어요' : open ? '아침 6시까지 · 다음 날 시험 준비 +25%' : '밤 9시부터 할 수 있어요',
          disabled: !due || !open || did, onClick: async () => { await runAllNight(this, P); this.toast('☕ 밤을 새웠다. 오늘 시험, 아는 건 다 맞히자!', 'good'); this.refreshHUD(); this.save(); } };
      }
      case 'nap':
        return { label: a.label, sub: '1시간', onClick: () => { this.advance(60); this.toast('책상에 엎드려 꿀잠을 잤다. 침 자국 주의.'); } };
      case 'eat': {
        const r = this.dining.byId[a.rest];
        if (!r) return { label: a.label || '식당', disabled: true, sub: '식단 자료를 못 불러왔어요' };
        const st = this.dining.status(r, this.day, h);
        const sub = st.weekend ? '주말에는 쉬어요' : st.open.length ? `${st.open[0].meal} 영업 중 · ${this.dining.priceRange(st.open)}`
          : st.next ? `쉬는 시간 · ${st.next.meal} ${fmtH(st.next.t[0])}부터` : '오늘 영업 끝';
        return { label: `🍚 ${r.short} (${r.floor})`, sub: st.open.length ? `${sub} · 들어가기` : sub, keep: !st.open.length, onClick: () => (st.open.length ? this.enterRestaurant(P, r) : this.restaurantMenu(P, r)) };
      }
      case 'cafe': {
        const price = a.price - (s.inv.tumbler ? 500 : 0); // 텀블러 할인
        return { label: a.label, sub: `${won(price)}${s.inv.tumbler ? ' (텀블러 할인)' : ''}`, disabled: s.money < price, onClick: async () => {
          const r = await runCafe(this, P, a); // 카페 안 (facility.js): 메뉴판 → 결제 → 자리 잡기·진동벨 번호 → 받기
          if (!r) return;
          s.money -= r.cost; this.advance(10); this.toast(`☕ ${r.hot ? '따뜻한' : '아이스'} ${a.drink || '커피'}로 카페인 충전 완료${r.xp ? ` · 경험치 +${r.xp}` : ''}`);
          if (r.xp) this.gainXP(r.xp); // 자리·진동벨 놀이 (eat_games.js seatBell)
          this.emit('action', { type: 'cafe', place: P.id }); this.refreshHUD(); this.save();
        } };
      }
      case 'kagong': { // 카공 (facility.js runKagong, 사용자 2026-12-10 "카페 카공" 넣어줘): 아메리카노 → 콘센트 자리 → 네 시간 공부. 결제 뒤 ✕ 면 커피값만
        const short = s.money < a.price;
        return { label: a.label, sub: short ? `아메리카노 값 ${won(a.price)}이 모자라요` : `${won(a.price)} · 4시간`, disabled: short, onClick: async () => {
          const r = await runKagong(this, P, a);
          if (!r) return;
          s.money -= r.cost;
          if (r.focus == null) { this.advance(10); this.refreshHUD(); this.save(); return; }
          this.advance(240);
          (s.studyLog ||= []).push(this.day); if (s.studyLog.length > 20) s.studyLog.shift(); // 시험 준비 (열람실 공부와 같게)
          const all = r.focus >= r.of;
          this.gainXP(this.boost(30 + (r.plug ? 10 : 0) + (all ? 10 : 0))); // 콘센트 자리 +10, 알림을 다 맞게 처리하면 +10
          this.toast(all ? '💻 아메리카노 한 잔으로 네 시간 집중! 경험치 +10' : '💻 카공 네 시간 끝! 오늘도 해냈어요', all ? 'gold' : '');
          this.emit('study', 1); this.emit('action', { type: 'kagong', place: P.id }); this.refreshHUD(); this.save();
        } };
      }
      case 'bungeo': { // C.C.C 붕어빵 (ccc_bungeo.js 천막, facility.js runBungeo, 사용자 2026-12-10 "ccc 붕어빵" 넣어줘): 추운 철에만, 하루 하나, 무료
        const on = bungeoSeason(this), got = s.flags.bungeoDay === this.day;
        return { label: a.label, sub: !on ? '늦가을·겨울·초봄에만 천막이 서요' : got ? '오늘 몫은 받았어요 · 내일 또 와요' : '무료 · 10분 · 경험치 +10', disabled: !on || got, onClick: async () => {
          const r = await runBungeo(this, P);
          if (!r) return;
          s.flags.bungeoDay = this.day;
          this.advance(10); this.emit('eat', 1);
          this.gainXP(10);
          this.toast(`🐟 따끈한 ${r.taste} 붕어빵, ${r.head ? '머리부터' : '꼬리부터'} 냠! · 경험치 +10`, 'good');
          this.emit('action', { type: 'bungeo', place: P.id }); this.refreshHUD(); this.save();
        } };
      }
      case 'bikerace': { // 따릉이 경주 (bike_race.js, 사용자 2026-12-10 아이디어.md "자전거 경주" 넣어줘): 동기와 박물관 앞 정류장까지. 안 타고 왔으면 1시간권을 빌린다. 경험치·완료는 bike_race.js
        const rent = !this.player.riding, short = rent && s.money < RACE.fare;
        return { label: a.label, sub: raceOn() ? '지금 경주 중이에요' : short ? `따릉이 1시간권 ${won(RACE.fare)}이 모자라요` : `${rent ? `따릉이 1시간권 ${won(RACE.fare)} · ` : ''}고리 따라 박물관 앞 정류장까지 약 300m`,
          disabled: raceOn() || short || this.cineOpen, onClick: () => runRace(this, P) };
      }
      case 'food': { // 동네 맛집 메뉴 하나 (맛집 수첩)
        const f = FOOD_SPOTS.find((o) => o.id === a.spot), m = f.menu.find((o) => o.name === a.dish);
        const H = f.hours || FOOD_HOURS[f.type], shut = !shopOpen(H, h) && !this.mainTurn('food', P.id) && this.story?.step?.on?.action !== 'food'; // 영업시간 밖이면 닫힘. 주 퀘스트·이야기 단계 차례면 연다 (mainTurn 규칙)
        return { label: `${m.icon || f.icon} ${m.name}`, sub: `${won(m.price)} · ${shut ? `문 닫음 (${fmtH(H[0])}~${fmtH(H[1] % 24)})` : '들어가기'}`, disabled: shut || s.money < m.price, shut: shut && H, onClick: async () => {
          const r = await runDiner(this, P, f, a.dish); // 가게 안 (facility.js): 메뉴판 → 주문 → 가게 놀이 → 계산
          if (r) this.eatFood(a.spot, r.dish);
          if (r?.xp) { this.gainXP(r.xp); this.toast(`${r.tag ? `✨ ${r.tag}! ` : ''}경험치 +${r.xp}`, r.tag ? 'good' : ''); } // 가게 놀이 (eat_games.js playDiner)
          this.refreshHUD();
        } };
      }
      case 'lostfound':
        return this.fun.lostButton();
      case 'shop':
        return { label: a.label, sub: '들어가서 골라 담고 계산해요', onClick: async () => {
          const r = await runShop(this, P, a.shop, SHOPS[a.shop]); // 가게 안 (facility.js): 진열대 → 장바구니 → 계산대
          if (!r) return;
          s.money -= r.cost;
          const got = Object.entries(r.items).map(([id, n]) => { s.inv[id] = (s.inv[id] || 0) + n; return `${SHOPS[a.shop].find((x) => x.id === id)?.name}${n > 1 ? ` ${n}개` : ''}`; });
          this.toast(`🛍️ ${got.join(', ')}을(를) 샀다`); this.refreshHUD(); this.save();
        } };
      case 'libseat': { // 중앙도서관 좌석 발권기 (kiosk.js)
        const L = this.kiosk.seat();
        return { label: a.label, sub: L ? `내 자리 ${L.room} ${L.no}번 · ${hm(L.until % 1440)}까지 · 연장 ${L.ext}/3` : '한 번 6시간, 연장 3번 · 내 자리에서 공부하면 경험치 +10', onClick: () => this.kiosk.open() };
      }
      case 'photobooth': // 아워에라 시대네컷 (photobooth.js): 친한 동기 셋과 네 컷
        return { label: a.label, sub: `${won(BOOTH.price)} · 친한 동기 셋과 네 컷, 앨범에 저장`, disabled: s.money < BOOTH.price, onClick: async () => { await runBooth(this); this.emit('action', { type: 'photobooth', place: P.id }); } };
      case 'myroom': { // 자취방 (story_room.js): 계약 전엔 방 보기·계약, 계약 뒤엔 집에 들어가 자기 (처음 밤은 자취 생활 장면)
        if (!s.home) { const r = ROOMS[0]; return { label: '🏠 원룸 보러 들어가기', sub: `보증금 ${r.dep}만 · 월세 ${r.rent}만 원 · 하자 찾기 · 계약 상식`, disabled: this.cineOpen, onClick: () => runRoom(this, r) }; }
        const ok = h >= 17 || h < 4 || this.mainTurn('gohome');
        return { label: '🏠 집에 들어가기', sub: !ok ? '저녁 5시부터 들어가 잘 수 있어요' : s.flags.living == null ? '자취 첫 밤 (주 퀘스트)' : '자고 내일 아침 등교 길 고르기', disabled: !ok || this.cineOpen, onClick: () => goHome(this) };
      }
      case 'gohome': // 통학: 역에서 집에 가면 내일 아침 등교 길을 고른다 (commute.js)
        return { label: a.label, sub: h >= 17 || h < 4 || this.mainTurn('gohome') ? '집에서 자고 내일 아침 회기역·청량리역·시립대입구 중 골라 등교' : '저녁 5시부터 집에 갈 수 있어요', disabled: !(h >= 17 || h < 4 || this.mainTurn('gohome')), onClick: () => goHome(this) };
      case 'sugang': { // PC방 수강신청 풀코스 (sugang.js)
        // 종강 뒤(방학)엔 끝난 과목이 시간표에 남아 있다: 다음 학기 첫날 아침으로 넘어가(closeTerm 이 시간표를 비운다) 신청 (사용자 2026-12-09 "2학기 수강신청하려고 하는데 이미 4과목 신청됐다면서 안 되네")
        // 이미 신청했어도 늘 들어갈 수 있다: 다시 들어가면 강좌조회에서 바로 더 신청 (사용자 2026-12-10 "피시방 가면 수강신청은 항상 할 수 있게 해주고")
        const n = s.tt.list.length, vac = n > 0 && s.tt.list.every((e) => e.done);
        return { label: a.label, sub: vac ? `${this.termText(this.term + 1)} 수강신청 · 개강 첫날 아침으로 넘어가요` : n ? `지금 ${n}과목 ${ttCredits(s)}학점 · 들어가서 더 신청할 수 있어요` : '장바구니에 담고, 서버시간 10시 정각에 광클', onClick: async () => {
          if (vac) this.nextTerm();
          const r = await this.sugang.run(P);
          if (r) this.toast(r.got ? `🎓 수강신청 끝! ${r.got}과목 신청${r.miss ? ` · 놓친 과목 ${r.miss}개는 다시 들어가 다른 과목으로` : ' · 올클!'}` : n && !vac ? '이번엔 새로 신청한 과목이 없어요' : '수강신청을 하나도 못 했어요… PC방에서 다시 해 보세요', r.got && !r.miss ? 'gold' : '');
          if (r && ttCredits(s) < this.catalog.rule.min) setTimeout(() => this.toast(`⚠️ 지금 ${ttCredits(s)}학점이에요. ${this.catalog.rule.min}학점 이상 채워야 수강신청이 끝나요 (PC방 수강신청에서 더 신청)`, ''), 1500);
          if (r?.got && !s.flags.sugangPC) { s.flags.sugangPC = true; this.gainXP(30); }
          if (r?.got) this.emit('action', { type: 'enroll' }); // 연출 중엔 이야기가 사건을 받지 않으니, 끝난 뒤 한 번 더 알린다 (1장 '첫 수강신청')
          this.refreshHUD(); this.save();
        } };
      }
      case 'print': { // 학생회관 지하 복사실: 학기 중 평일 09:00~19:30 (학교 편의시설 안내). 중앙도서관 4층 전자정보실은 a.until 18시까지 (사용자 2026-12-10)
        const end = a.until || 19.5, open = this.mainTurn('print', P.id) || (this.day % 7 < 5 && h >= 9 && h < end);
        return { label: a.label, sub: open ? `${won(a.price)}, 10분 · PC 에서 직접 출력` : `평일 09:00~${fmtH(end)}에 열어요`, disabled: !open || s.money < a.price, onClick: async () => {
          const r = await runPrint(this, P, a); // 복사실 안 (facility.js): USB 파일 → 인쇄 설정 → 결제 → 출력
          if (!r) return;
          s.money -= r.cost; s.inv.printout = (s.inv.printout || 0) + 1; this.advance(10);
          this.toast(`🖨️ 과제 10쪽 ${r.color ? '컬러' : '흑백'}${r.duplex ? ' 양면' : ''} 출력 완료. 아직 따끈따끈하다`);
          this.emit('action', { type: 'print', place: P.id }); this.refreshHUD(); this.save();
        } };
      }
      case 'job':
        return { label: a.label, sub: `+${won(a.pay)}`, disabled: !(h >= 9 && h < 20), onClick: async () => {
          if (/서점/.test(a.label) && !(await runBookJob(this, P))) return; // 서점 안 (facility.js): 새 책 여섯 권을 맞는 칸에
          s.money += a.pay; this.advance(a.hours * 60); this.gainXP(15);
          this.toast(`아르바이트 끝! ${won(a.pay)} 벌었다.`, 'good');
          this.emit('action', { type: 'job', place: P.id }); this.refreshHUD(); this.save();
        } };
      case 'sleep':
        return { label: a.label, sub: h >= 20 || h < 5 ? '내일 아침 7시 30분까지' : '낮잠 2시간', onClick: () => {
          this.player.setRiding(false);
          if (h >= 20 || h < 5) {
            const target = (h >= 20 ? this.day + 1 : this.day) * 1440 + 7.5 * 60;
            this.advance(target - this.s.t);
            this.toast('푹 자고 일어났다. 좋은 아침!', 'good');
          } else {
            this.advance(120); this.toast('달콤한 낮잠을 잤다.');
          }
          this.save();
        } };
      case 'exercise': {
        const done = s.flags.exDay === this.day;
        return { label: a.label, sub: '1시간', onClick: async () => {
          const r = await runWorkout(this, P); // 운동 (facility.js): 초록 칸에서 박자 맞춰 8번
          if (!r) return;
          this.advance(60); this.gainXP(15);
          if (!done) { s.flags.exDay = this.day; this.toast('땀 흘리고 나니 개운하다', 'good'); }
          else this.toast('오늘 운동 두 번째! 몸이 가볍다.');
          this.emit('exercise', 1); this.refreshHUD(); this.save();
          if (P.id === 'wellness') setTimeout(() => this.workoutQuiz(), 400); // 웰니스센터: 운동 상식 퀴즈 한 문제
        } };
      }
      case 'hawk': return { label: a.label, sub: s.flags.hawk == null ? '서울시립대 상징 장산곶매 · 경험치 +15' : '다시 날아오를까?', disabled: this.cineOpen, onClick: () => runHawk(this) }; // 이루매 벽화 (campus_fun.js)
      case 'fish': return { label: a.label, sub: s.flags.fishDay === this.day ? '오늘은 이미 잡아 봤어요 · 잡으면 바로 놓아줘요' : '손으로 잡았다가 바로 놓아주기 · 경험치 +10', disabled: this.cineOpen, onClick: () => runFish(this) }; // 하늘못 잉어 (campus_fun.js)
      case 'swim': return { label: a.label, sub: '물 가운데까지 갔다 오기 · 현실에서는 하면 안 돼요', disabled: this.cineOpen, onClick: () => runSwim(this) }; // 하늘못 수영 (campus_fun.js, 사용자 2026-12-10)
      case 'wish': // 소원을 고르고 동전 던지는 장면 (story_wish.js, 사용자 2026-12-09). 흰 원반에 올리면 경험치 +5 (B1)
        return { label: a.label, sub: won(100), disabled: s.money < 100 || this.cineOpen, onClick: async () => {
          const w = await chooseWish(this);
          if (!w || s.money < 100 || this.cineOpen) return;
          const r = await runWish(this, w);
          if (!r) return; // 던지기 전에 ✕·Esc: 동전도 그대로
          s.money -= 100;
          if (s.flags.wishDay !== this.day) { s.flags.wishDay = this.day; this.gainXP(10); }
          if (r.disc) this.gainXP(5);
          this.toast(r.disc ? '🎯 소원이 원반에 올라갔다! 경험치 +5' : pick(WISHES), r.disc ? 'good' : '');
          this.save();
          this.emit('action', { type: 'wish', place: P.id });
        } };
      case 'museum':
        return { label: a.label, sub: s.flags.museumDay === this.day ? '오늘은 이미 관람했어요' : '시립대 상식 퀴즈 1문제', keep: true, onClick: () => this.museum() };
      case 'show': {
        const open = h >= 12 && h < 21, done = s.flags.showDay === this.day;
        return { label: a.label, sub: done ? '오늘 공연은 끝났어요' : open ? '1시간 30분' : '공연 12~21시', disabled: done || !open, onClick: () => {
          s.flags.showDay = this.day; this.advance(90); this.gainXP(25);
          this.toast(pick(a.lines || SHOWS)); // a.lines: 그 장소만의 공연 (자작마루 소강당)
        } };
      }
      case 'idcard': // 포털 동의 → 우리WON뱅킹 신청 → 모바일ID QR → 카드 받기 (idcard.js, 아이디어 2026-12-08)
        return { label: a.label, sub: s.inv.idcard ? '이미 받았어요 · 가방(Tab)에서 보기' : '포털 동의 → 은행 앱 신청 → 모바일 QR → 카드', disabled: !!s.inv.idcard, onClick: () => {
          runIdCard(this, P, () => { s.inv.idcard = 1; this.emit('action', { type: 'idcard', place: P.id }); this.save(); });
        }, keep: true };
      case 'idfood': case 'iddoor': { // 학생증 강화 (idcard.js runIdPlus, 사용자 2026-12-09): 실물 학생증에 전자식권·건물 출입 등록
        const did = s.flags[a.type === 'idfood' ? 'idFood' : 'idDoor'] != null;
        return { label: a.label, sub: !s.inv.idcard ? '학생증부터 받아요 (대학본부)' : did ? '등록했어요' : a.type === 'idfood' ? '실물 학생증 · 실제는 평일 12~14시' : '실물 학생증 · 모바일 QR 로는 문이 안 열려요',
          disabled: !s.inv.idcard || did || this.cineOpen, keep: true, onClick: () => runIdPlus(this, a.type) };
      }
      case 'scholarship': {
        const week = Math.floor(this.day / 7);
        const gpa = s.gc ? s.gp / s.gc : 0;
        const ok = s.flags.scholarWeek !== week && gpa >= 3.5 && s.gc >= 9;
        return { label: a.label, sub: s.flags.scholarWeek === week ? '이번 주는 이미 받았어요' : `평점 3.5 이상, 9학점 이상 (지금 ${gpa.toFixed(2)})`, disabled: !ok, onClick: () => {
          s.flags.scholarWeek = week; s.money += 50000; this.toast('🎓 성적 장학금 ₩50,000 지급!', 'gold');
        } };
      }
      case 'view': {
        const done = s.flags.viewDay === this.day;
        return { label: a.label, sub: done ? '오늘은 이미 봤어요' : '', onClick: () => {
          if (!done && this.peakView.pending()) return this.peakView.play(); // 퀘스트 중 처음이면 야경 연출부터
          if (!done) { s.flags.viewDay = this.day; this.gainXP(30); }
          if (!done && this.fun.buff() === 'hiking') { this.gainXP(30); setTimeout(() => this.toast(`⛰️ ${this.fun.club().name}답게 가볍게 정상! 경험치 +30`, 'good'), 1200); } // 체력이 없어져 산악 동아리 혜택은 경험치로
          this.toast(pick(VIEW_LINES));
          this.emit('action', { type: 'view', place: P.id });
        } };
      }
      case 'rest': {
        const ok = (s.flags.restAt || -999) < s.t - 60;
        return { label: a.label, sub: ok ? '20분' : '조금 전에 쉬었어요', disabled: !ok, onClick: () => {
          s.flags.restAt = s.t; this.advance(20); this.toast(a.text || '바람이 선선하다. 잠깐의 여유.'); // a.text: 그 장소만의 한 줄 (생활관 공용 주방)
        } };
      }
    }
    return { label: a.label || a.type, disabled: true };
  }

  // 식당: 오늘 식단(조식, 중식, 석식)과 지금 열린 코너
  restaurantMenu(P, r) {
    const s = this.s, h = this.hour, st = this.dining.status(r, this.day, h), d = st.day;
    let html = `<p class="muted small">📍 ${esc(r.b)} ${esc(r.floor)} · ${esc(r.hours)}</p>`;
    if (!d) html += '<p>주말에는 문을 닫아요. 평일에 다시 와 주세요.</p>';
    else {
      html += `<div class="menu-date">${this.dining.dayLabel(this.day)}요일 식단 <span class="muted small">학교 식단표 ${esc(d.date)} 그대로</span></div>`;
      for (const meal of MEALS) {
        const cs = d.meals[meal];
        if (!cs) continue;
        const now = cs.some((c) => c.t && h >= c.t[0] && h < c.t[1]);
        html += `<div class="menu-meal ${now ? 'now' : ''}"><div class="mm-head">${meal}${now ? ' <span class="pill-now">지금</span>' : ''}</div>${menuRows(cs)}</div>`;
      }
    }
    if (r.note) html += `<p class="muted small">${esc(r.note)}</p>`;
    const btns = st.open.length ? [{ label: `🍚 ${r.short} 들어가기`, sub: '코너 고르기 → 식권 발매기 → 배식구', cls: 'primary', onClick: () => this.enterRestaurant(P, r) }] : [];
    if (!btns.length) btns.push({ label: st.weekend ? '주말 휴무' : st.next ? '지금은 영업 시간이 아니에요' : '오늘 영업이 끝났어요', sub: st.next ? `${st.next.meal} ${fmtH(st.next.t[0])}부터` : '', disabled: true });
    // 아직 안 열었으면 열 때까지 기다리기 (사용자 2026-12-09 "넣어줘")
    const w = st.open.length || !st.next ? 0 : Math.round(st.next.t[0] * 60 - this.minuteOfDay);
    if (w > 0) btns.push({ label: `⏩ ${st.next.meal} ${fmtH(st.next.t[0])}까지 기다리기`, sub: `${hm(w)} 동안 시간이 흘러요`, keep: true, disabled: this.cineOpen, onClick: () => { this.advance(w); this.save(); this.restaurantMenu(P, r); } });
    btns.push({ label: '📅 이번 주 식단', keep: true, onClick: () => this.weekMenu(P, r) });
    this.modal(`🍚 ${r.name}`, html, btns, { wide: true });
  }
  weekMenu(P, r) {
    const w0 = this.day - this.weekday;
    const rows = [0, 1, 2, 3, 4].map((i) => {
      const d = this.dining.dayOf(r, w0 + i);
      if (!d) return '';
      const cells = MEALS.map((m) => `<td>${(d.meals[m] || []).filter(isMeal).map((c) => esc(c.menu[0])).filter((v, k, a) => a.indexOf(v) === k).slice(0, 3).join('<br>') || '<span class="muted">-</span>'}</td>`).join('');
      return `<tr class="${i === this.weekday ? 'today' : ''}"><th>${WEEKDAYS[i]}<br><small class="muted">${esc(d.date)}</small></th>${cells}</tr>`;
    }).join('');
    this.modal(`📅 ${r.short} 이번 주 식단`, `<table class="menu-week"><tr><th></th>${MEALS.map((m) => `<th>${m}</th>`).join('')}</tr>${rows}</table>
      <p class="muted small">출처: 서울시립대 식당 및 식단표 (${esc(this.dining.src.weeks?.join(', ') || '')} 주). 게임 주마다 번갈아 보여 줘요.</p>`,
    [{ label: '← 오늘 메뉴로', keep: true, onClick: () => this.restaurantMenu(P, r) }], { wide: true });
  }
  // 식당 안 (facility.js): 코너 간판 → 식권 발매기 → 배식구 → 자리. '이번 주 식단'은 겹창으로
  async enterRestaurant(P, r) {
    sfx.play('door');
    const res = await runCafeteria(this, P, r);
    if (res?.week) return this.weekMenu(P, r);
    if (res?.item) this.eatMeal(P, r, res.item);
    this.refreshHUD(); this.save();
  }
  eatMeal(P, r, c) {
    const s = this.s;
    s.money -= c.p;
    const meal = isMeal(c);
    this.advance(meal ? 30 : 10);
    this.toast(`${c.menu[0]} ${pick(meal ? ['한 그릇 뚝딱!', '오늘 메뉴 성공적!', '든든하게 먹었다.'] : ['냠냠.', '입가심 완료.'])}`);
    if (meal) { s.stats.meals++; this.emit('eat', 1); this.emit('action', { type: 'eat', place: P.id }); }
  }

  // 웰니스센터 운동 상식 퀴즈 (QUIZ.workout): 맞히면 경험치 +10, 풀이를 보여 준다
  workoutQuiz() {
    const q = pick(QUIZ.workout), order = shuffle(q.a.map((t, i) => ({ t, ok: i === q.c })));
    this.modal('🏋️ 운동 상식 퀴즈', `<div class="quiz-q">${esc(q.q)}</div>`, order.map((o) => ({ label: o.t, keep: true, onClick: () => {
      if (o.ok) this.gainXP(10);
      this.modal(o.ok ? '⭕ 정답! 경험치 +10' : '❌ 아쉬워요', `<p>${esc(q.why)}</p>`, [{ label: '확인', cls: 'primary' }]);
    } })));
  }
  // 수업: 퀴즈 3문제. cls가 있으면 시간표 수업(출석, 성적), 없으면 청강(경험치만)
  lecture(P, subject, course, major, cls) {
    const s = this.s;
    const t = quizTopic(course), pool = shuffle(QUIZ_TOPIC[t] || QUIZ[t] || QUIZ[subject] || QUIZ.liberal).slice(0, 3); // 과목 이름에 맞는 세부 주제 (quiz_topics.js)
    if (Math.random() < 0.25) pool[2] = pick(QUIZ.uos);
    const late = cls && this.minuteOfDay > cls.x.s;
    const first = cls && !cls.e.att && !this.story.ff; // 그 과목 첫 수업: 건물 바깥을 잠깐 비춘다 (classShot, 종소리도 거기서)
    if (cls) { cls.e.last = `${this.day}:${cls.x.s}`; if (!first) sfx.play('classbell'); }
    let n = 0, right = 0;
    const speak = /^대학영어/.test(course); // 대학영어(R·S·W): 퀴즈 대신 영어 문장 소리 내어 읽기 (speaking.js). 요약 노트는 쓰지 않는다
    const useNote = !speak && (s.inv.note || 0) > 0;
    if (useNote) s.inv.note--;
    const ask = () => {
      const q = pool[n];
      const order = shuffle(q.a.map((t, i) => ({ t, ok: i === q.c })));
      if (useNote) { const wrong = order.findIndex((o) => !o.ok); order[wrong].removed = true; }
      const tag = cls ? (major ? ' · 전공' : cls.e.cat === 'general' ? ' · 교양' : ' · 일반선택') : ' · 청강';
      const html = `<div class="quiz-meta"><span>${esc(course)}${tag}</span><span>${n + 1} / 3${useNote ? ' · 📝 요약 노트' : ''}</span></div><div class="quiz-q">${esc(q.q)}</div>`;
      let answered = false;
      this.modal(`${P.icon} ${cls ? `${cls.e.b} ${cls.e.room}` : `${P.name} 강의실`}`, html, order.map((o, i) => ({
        label: `${i + 1}. ${o.removed ? '<s class="muted">' + esc(o.t) + '</s>' : esc(o.t)}`, raw: true, disabled: o.removed, keep: true,
        onClick: (btn) => {
          if (answered) return;
          answered = true;
          if (o.ok) right++;
          btn.classList.add(o.ok ? 'correct' : 'wrong');
          if (!o.ok) [...$('m-btns').children].forEach((b, j) => { if (order[j].ok) b.classList.add('correct'); });
          setTimeout(() => { n++; if (n < 3) ask(); else finish(); }, o.ok ? 550 : 1100);
        },
      })), { noClose: true });
    };
    const finish = () => {
      s.stats.lectures++;
      if (!cls) { // 청강
        this.advance(75);
        const xp = this.boost(Math.round((12 + right * 8) * (major ? 1.2 : 1) * LESSON_XP));
        this.modal('청강 끝', `<p style="text-align:center">${right} / 3 정답 · 경험치 +${xp}</p><p class="muted small">청강은 학점이 없어요. 학점은 PC방에서 수강신청한 수업(🗓️ 시간표 T)에 출석해야 받아요.</p>`, [{ label: '확인', cls: 'primary next' }]);
        this.gainXP(xp);
        this.emit('lecture', 1);
        this.emit('action', { type: 'lecture', place: P.id });
        this.save();
        return;
      }
      const { e, x } = cls;
      this.advance(Math.max(30, x.s + x.dur - Math.floor(this.minuteOfDay)));
      e.att++; e.pts += right;
      const held = heldOf(e, this.day, Math.floor(this.minuteOfDay));
      const xp = this.boost(Math.round((20 + right * 12) * (major ? 1.25 : 1) * (late ? 0.8 : 1) * LESSON_XP));
      const txt = `<p style="text-align:center">${right} / 3 정답 · 경험치 +${xp}${late ? ' (지각)' : ''}</p><p style="text-align:center">출석 ${e.att} / ${held}</p>`
        + `<p class="muted small">성적은 ${EXAM.mid.week}주차 중간고사와 ${EXAM.fin.week}주차 기말고사를 보고 나와요. 출석이 수업의 3/4보다 적으면 F예요.</p>`;
      this.modal('수업 끝', `<div class="grade">${GRADES[right][0]}</div>${txt}`, [{ label: '확인', cls: 'primary next' }]);
      this.startRush(e);
      this.gainXP(xp);
      this.emit('lecture', 1);
      this.emit('action', { type: 'lecture', place: P.id });
      this.emit('action', { type: 'class', place: P.id });
      this.checkQuest();
      if (s.credits >= this.catalog.gradCredits(s) && !s.graduated) { s.graduated = true; setTimeout(() => this.graduate(), 900); }
      this.save();
    };
    const go = () => {
      if (speak) runSpeaking(this, { course, tag: cls ? ' · 교양' : ' · 청강', title: `${P.icon} ${cls ? `${cls.e.b} ${cls.e.room}` : `${P.name} 강의실`}` }).then((r) => { right = r; finish(); });
      else if (dozes(this)) doze(this, `${P.icon} ${cls ? `${cls.e.b} ${cls.e.room}` : `${P.name} 강의실`}`, ask); // 졸다가 교수님 박수 (story_advise.js, 사용자 2026-12-09)
      else ask();
    };
    if (first) this.classShot(P, cls.e).then(go); else go();
  }
  // 그 과목 첫 수업 (몰입감, 사용자 2026-12-09): 출석 창 전에 건물 바깥을 3초쯤 비추며 천천히 다가가고, 가운데에 과목 이름과 강의실. 종소리도 이때.
  // 카메라는 건물 가운데에서 문 앞으로 나온 쪽 26m 밖, 5.5m 높이에서 문 위를 본다 (그 자리가 다른 건물 안이면 당긴다). 연출 동안 시간은 멈춘다
  async classShot(P, e) {
    const D = this.cine, W = this.world;
    if (D.playing || !P.spot || !P.anchor) return;
    const [sx, sz] = P.spot, L = Math.hypot(sx - P.anchor[0], sz - P.anchor[1]), ux = (sx - P.anchor[0]) / L, uz = (sz - P.anchor[1]) / L;
    if (!(L > 1)) return; // 문 자리와 건물 가운데가 겹치면 방향을 모른다
    const solid = (r) => { const c = W.isBlocked(sx + ux * r, sz + uz * r, 1); return c && !c.prop; };
    let r0 = 26;
    while (r0 > 10 && solid(r0)) r0 -= 3;
    const gy = W.groundAt(sx, sz), look = new THREE.Vector3(sx, gy + 6, sz), at = new THREE.Vector3();
    this.closeModal();
    D.begin();
    await D.fade(true, { ms: 350 });
    D.frame((t) => { const r = r0 * (1 - 0.28 * Math.min(1, t / 3.3)), x = sx + ux * r, z = sz + uz * r; return at.set(x, Math.max(W.groundAt(x, z), gy) + 5.5, z); }, look);
    await D.fade(false, { ms: 500 });
    sfx.play('classbell');
    await D.caption(e.name, { sub: `첫 수업 · ${e.b} ${e.room}`, ms: 1700 });
    await D.fade(true, { ms: 400 });
    D.end();
    await D.fade(false, { ms: 350 });
  }

  museum() {
    const s = this.s;
    const fact = pick(MUSEUM_FACTS);
    if (s.flags.museumDay === this.day) {
      this.modal('🏺 박물관', `<p>${esc(fact)}</p>`, [{ label: '확인', cls: 'primary next' }]);
      return;
    }
    s.flags.museumDay = this.day;
    const q = pick(QUIZ.uos);
    const order = shuffle(q.a.map((t, i) => ({ t, ok: i === q.c })));
    this.modal('🏺 박물관', `<p>${esc(fact)}</p><div class="quiz-q">${esc(q.q)}</div>`, order.map((o, i) => ({
      label: `${i + 1}. ${o.t}`, keep: true, onClick: (btn) => {
        btn.classList.add(o.ok ? 'correct' : 'wrong');
        if (o.ok) this.gainXP(25);
        setTimeout(() => { this.forceCloseModal(); this.toast(o.ok ? '정답! 경험치 +25' : `아쉬워요. 정답은 "${q.a[q.c]}"`); }, 800);
      },
    })), { noClose: true });
    this.advance(40);
  }

  graduate() {
    const s = this.s;
    const gpa = s.gc ? (s.gp / s.gc).toFixed(2) : '0.00';
    this.modal('🎓 졸업을 축하해요!', `<p>${esc(s.name)}님, 졸업 학점 ${this.catalog.gradCredits(s)}학점을 모두 채웠어요.</p>
      <ul class="list"><li><span>평점</span><b>${gpa} / 4.5</b></li><li><span>들은 수업</span><b>${s.stats.lectures}개</b></li>
      <li><span>모은 도장</span><b>${Object.keys(s.stamps).length}개</b></li><li><span>걸은 거리</span><b>${(s.stats.walk / 1000).toFixed(1)}km</b></li></ul>
      <p class="muted small">졸업 뒤에도 캠퍼스를 계속 돌아다닐 수 있어요.</p>`, [{ label: '계속하기', cls: 'primary next' }]);
  }

  // ---------------------------------------------------------- 성장
  gainXP(n) {
    const s = this.s;
    s.xp += n;
    let need = this.xpNeed();
    while (s.xp >= need) {
      s.xp -= need; s.lv++;
      sfx.play('levelup'); // 같은 순간 금색 알림 종소리는 sfx.js 가 거른다
      const t = LEVEL_TITLES.find(([lv]) => lv === s.lv); // 5레벨마다 새 칭호 (achievements.js)
      this.toast(`⬆️ 레벨 업! Lv.${s.lv}${t ? ` · 새 칭호 「${t[1]}」` : ''}`, 'gold');
      if (t) this.titleUp(t[1], s.lv);
      need = this.xpNeed();
    }
  }
  xpNeed() { return 100; } // 한 레벨 = 경험치 100 (사용자 2026-12-10 "한 레벨 올리는 걸 100으로 통일하자"; 예전 100 + (레벨-1)×50 은 퀘스트 보상을 다 받아도 Lv.10)
  // 새 칭호 알림 (story.css #title-up, 사용자 2026-12-09 "칭호 받을 때 … 멋지게 화면을 구성해줘"): 가운데 빛살·금빛 이름, 3.4초 뒤 사라진다.
  //   장면 중이면 끝난 뒤에 띄운다. 조작은 막지 않는다
  titleUp(name, lv) {
    if (this.cineOpen) { setTimeout(() => this.titleUp(name, lv), 600); return; }
    document.getElementById('title-up')?.remove();
    const el = document.createElement('div'), N = 14;
    el.id = 'title-up';
    const sparks = Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2, r = 150 + (i % 3) * 55; return `<i class="tu-spark" style="--dx:${Math.round(Math.cos(a) * r)}px;--dy:${Math.round(Math.sin(a) * r * 0.6)}px;animation-delay:${(0.2 + (i % 4) * 0.06).toFixed(2)}s"></i>`; }).join('');
    el.innerHTML = `<div class="tu-dim"></div><div class="tu-rays"></div><div class="tu-wrap">${sparks}<span class="tu-kicker">새 칭호</span><div class="tu-name">「${esc(name)}」</div><div class="tu-sub">Lv.${lv} 달성 · 이름 옆에 붙어요</div></div>`;
    document.body.appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 500); }, 3400);
  }
  // 집중 사탕: 먹고 나서 처음 하는 공부, 수업 경험치 1.5배
  boost(xp) {
    const F = this.s.fun;
    if (!F?.focus) return xp;
    F.focus = 0;
    setTimeout(() => this.toast('🍬 집중 사탕 효과! 경험치 1.5배', 'good'), 500);
    return Math.round(xp * 1.5);
  }

  // ---------------------------------------------------------- 퀘스트, 할 일
  emit(ev, info) {
    const s = this.s;
    if (ev === 'eat') sfx.play('eat');
    this.story.onEvent(ev, info);
    if (ev === 'action' && info?.type) {
      // 한 번이라도 한 행동은 s.did 에 첫날을 적는다 (퀘스트의 did·parts 판정, 앞으로 올 주 퀘스트)
      const D = (s.did ||= {});
      D[info.type] ??= this.day;
      if (info.place) D[`${info.type}@${info.place}`] ??= this.day;
      // 아직 차례가 안 온 주 퀘스트의 투어 칸도 미리 채운다 (그 단계에 닿으면 끝난 칸으로)
      MAIN_QUESTS.forEach((Q, i) => { if (i > s.quest && Q.goal.tour) this.tourHit(Q.goal, info, true); });
    }
    // 본 퀘스트, 서브 퀘스트
    const hit = (g) => (g.talk && ev === 'talk' && info === g.talk)
      || (g.action && ev === 'action' && info.type === g.action && (!g.place || info.place === g.place))
      || (g.tour && ev === 'action' && this.tourHit(g, info));
    for (const q of this.sideOpen()) if (hit(q.goal)) this.completeSide(q);
    const q = MAIN_QUESTS[s.quest];
    if (q && hit(q.goal)) this.completeQuest();
  }
  checkQuest() {
    const s = this.s;
    const met = (g) => (g.stamps && Object.keys(s.stamps).length >= g.stamps) || (g.credits && s.credits >= g.credits)
      || (g.year && this.catalog.yearOf(s) >= g.year) || (g.grad && s.credits >= this.catalog.gradCredits(s))
      || (g.club && s.fun?.club) // 이미 동아리에 든 사람은 '동아리 가입하기'를 바로 넘긴다
      || (g.did && s.did?.[g.did] != null) || (g.test && g.test(this))
      || (g.tour && g.tour.every((_, i) => this.tourState(g)[i])) || (g.parts && g.parts.every((p) => p[1](this)));
    for (const q of this.sideOpen()) if (met(q.goal)) this.completeSide(q);
    const q = MAIN_QUESTS[s.quest];
    if (q && met(q.goal)) this.completeQuest();
  }
  // 순간이동 뒤 따라가는 카메라를 바로 내 등 뒤로 (먼 데서 미끄러져 오며 땅속을 지나지 않게, cine.end 와 같은 방식)
  snapCamera() {
    const h = this.player.heading, p = this.player.pos, c = this.cam;
    c.yaw = h + Math.PI; c.pitch = 0.32; c.cur = c.dist;
    c.target.set(p.x, p.y + 1.6, p.z); c.update(0, { look: { dx: 0, dy: 0 }, zoom: 0 }, p);
  }
  // 행정 투어처럼 여러 곳을 들르는 퀘스트: 들른 곳을 s.tour 에 적고, 다 들르면 true
  tourState(g) { return g.key ? ((this.s.tours ||= {})[g.key] ||= {}) : (this.s.tour ||= {}); } // 투어마다 따로 (행정 투어는 옛 저장대로 s.tour)
  tourHit(g, info, quiet = false) {
    const d = this.tourState(g);
    g.tour.forEach(([type, place], i) => {
      if (d[i] || info.type !== type || (place && info.place !== place)) return;
      d[i] = 1;
      if (!quiet) { this.toast(`📋 ${g.label || '행정 투어'} ${g.tour.filter((_, k) => d[k]).length}/${g.tour.length}: ${g.names[i]} 완료`, 'good'); this.sendCard(TOUR_CARDS[type]); }
    });
    return g.tour.every((_, i) => d[i]);
  }
  // 주 퀘스트의 칸들 (tour, parts): [{ name, done, at }]. at = 길 안내할 곳 (장소 id 또는 college·team·jong·station)
  questParts(q) {
    const G = q?.goal;
    if (G?.tour) { const d = this.tourState(G); return G.tour.map((_, i) => ({ name: G.names[i], done: !!d[i], at: G.at?.[i] || null })); }
    if (G?.parts) return G.parts.map(([name, f, at]) => ({ name: typeof name === 'function' ? name(this) : name, done: !!f(this), at: at || null })); // 이름이 함수면 지금 상태에 맞는 글 (방학 단추 위치)
    return null;
  }
  // 서브 퀘스트 (content.js SIDE_QUESTS): 아직 안 끝낸 것
  sideOpen() { const d = (this.s.side ||= {}); return SIDE_QUESTS.filter((q) => d[q.id] == null); }
  completeSide(q) {
    const s = this.s, r = q.reward || {};
    s.side[q.id] = this.day;
    this.sendCard(QUEST_CARDS[q.id]); // 실제 장소·절차 카드 (placeinfo.js)
    if (s.sideOn === q.id) { s.sideOn = null; if (this.dest?.side === q.id) this.clearDest(); }
    const parts = r.xp ? `+${r.xp} XP` : ''; // 퀘스트 보상은 경험치만 (사용자 2026-12-09)
    setTimeout(() => {
      this.toast(`🏁 서브 퀘스트 완료: ${q.title} ${parts ? `(${parts})` : ''}`, 'gold quest');
      if (r.xp) this.gainXP(r.xp);
      this.save();
    }, 350);
  }
  // 손 (docs/아이디어.md, 사용자 2026-12-07 "마우스가 손 역할 … 배그처럼 중앙에 기준점, 클릭하면 그 지점에 작용"): 끌지 않고 누르면
  //   캐릭터가 화면 가운데 점 쪽으로 손을 뻗고, 그 점이 손 닿는 곳의 만질 수 있는 것(지금은 창공관 벽 속 거인)을 가리키면 그것에 작용한다
  hand() {
    const cam = this.cam.camera, d = cam.getWorldDirection(new THREE.Vector3());
    this.player.reachTo(Math.atan2(d.x, d.z));
    const hit = this.giant.poke(cam.position, d, this.player.pos);
    const el = $('aim'); el.classList.remove('hit', 'miss'); void el.offsetWidth; el.classList.add(hit ? 'hit' : 'miss');
  }
  // 서브 퀘스트 수락 (사용자 2026-12-07 "서브 퀘스트도 수락 버튼이 있고 누르면 주 퀘스트처럼 길찾기"): 한 번에 하나, 장소가 있으면 바로 길 안내
  // 빌넣 길 안내 (사용자 피드백 2026-12-08 "빌넣: 공간정보창의설계는 길찾기(파란색) 안 떠요"): 남은 빌넣 과목 첫째의 강의 건물
  billDest() {
    const e = this.sugang?.bills()[0], P = e && this.placeOfBuilding(e.b);
    if (!P?.spot) return null;
    return { ...(this.dests?.find((o) => o.name === P.name) || { name: P.name, x: P.spot[0], z: P.spot[1] }), short: `${P.name} (빌넣: ${e.name})`, bill: e.key };
  }
  // 서브 퀘스트가 지금 기다리는 장소 (도착 장면 sideTick·길 안내 sideDest 가 같이 쓴다)
  //   여러 곳을 차례로 가는 퀘스트(goal.parts)는 안 끝난 첫 칸의 장소 (사용자 2026-12-10 '1918년의 흔적'·'대동제 준비' "넣어줘"),
  //   'place:<id>' 는 그 장소, 'deptb' 는 우리 학과 건물 (짝선짝후). 자유전공학부는 학과 건물이 없어 자유융합대학 행정실이 있는 창공관 (data/floors.json)
  sidePlace(q) {
    if (q?.goal?.parts) return this.placeById[this.questParts(q).find((o) => !o.done)?.at] || null;
    if (q?.target?.startsWith('place:')) return this.placeById[q.target.slice(6)] || null;
    if (q?.target === 'deptb') return this.profs?.depts.find((D) => D.dept === this.deptName())?.P || this.placeById.changgong;
    if (q?.target === 'cafe') { // 카페 맛집 5곳 (사용자 2026-12-10 아이디어 "카페 맛집 찾기"): 맛집 수첩에 아직 안 적은 가장 가까운 카페
      const p = this.player.pos, d = (o) => Math.hypot(o.spot[0] - p.x, o.spot[1] - p.z);
      return this.places.filter((o) => CAFES.has(o.food) && !this.s.food?.[o.food]).sort((a, b) => d(a) - d(b))[0] || null;
    }
    return null;
  }
  sideDest(q) {
    const s = this.s, p = this.player.pos;
    let P = null;
    if (q.goal?.parts || q.target?.startsWith('place:') || q.target === 'deptb' || q.target === 'cafe') P = this.sidePlace(q);
    else if (q.id === 'cc' && s.cc?.want && !s.cc.end) P = this.placeById[CC_STEPS[s.cc.seen]?.place]; // 씨씨: 약속이 잡혔으면 만날 곳 (QA 2026-12-09: 길 안내가 없어 만날 곳을 개인 메시지로만 알았다)
    else if (q.id === 'idplus') P = this.placeById[s.flags.idFood == null ? 'sc' : 'hq']; // 학생증 강화: 안 한 곳부터
    else if (q.target === 'dept') P = this.profs?.depts.find((D) => D.dept === this.deptName())?.P; // 학업설계상담: 우리 학과 건물 (교수님이 평일 낮에 그 둘레를 걷는다)
    else if (q.target === 'stamp') P = this.places.filter((o) => o.stamp && !s.stamps[o.id]).sort((a, b) => Math.hypot(a.spot[0] - p.x, a.spot[1] - p.z) - Math.hypot(b.spot[0] - p.x, b.spot[1] - p.z))[0];
    if (!P) return null;
    return { ...(this.dests?.find((o) => o.name === P.name) || { name: P.name, x: P.spot[0], z: P.spot[1] }), short: P.name, side: q.id };
  }
  openSide(id) {
    const s = this.s, q = SIDE_QUESTS.find((o) => o.id === id);
    if (!q) return;
    const on = s.sideOn === id, done = s.side?.[id] != null, d = !done && this.sideDest(q), r = q.reward || {};
    if (on && !done && id === 'trace1918' && traceOpen(this)) return; // 1918년의 흔적: 지금 들고 있는 단서 사진 창 (story_trace.js)
    const rw = r.xp ? `+${r.xp} XP` : '';
    const btns = done ? [] : on
      ? [...(d ? [{ label: '다시 길 안내', cls: 'primary', onClick: () => this.setDest(d) }] : []), { label: '그만두기', onClick: () => { s.sideOn = null; if (this.dest?.side === id) this.clearDest(); const k = q.goal.did?.startsWith('meet_') && q.goal.did.slice(5); if (k) this.chat.questDrop(k); this.refreshHUD(); } }]
      : [{ label: d ? '수락하고 길 안내' : '수락', cls: 'primary', onClick: () => this.acceptSide(q) }];
    this.modal(`${done ? '✅' : on ? '▶️' : '📌'} ${q.title}`, `<p>${esc(q.desc)}</p>${rw ? `<p class="muted small">보상 ${rw}</p>` : ''}${!done && !d ? '<p class="muted small">정해진 장소가 없어 길 안내는 없어요. 수락하면 왼쪽 서브 칸 맨 위에 붙어요.</p>' : ''}`,
      [...btns, { label: '닫기' }]);
  }
  // 장소·절차 카드 (사용자 2026-12-08 "채팅에 사진도 넣어줄래? 보건소 퀘스트는 보건소 사진을 넣고 몇층에 있다 등등",
  //   "우체국 등등 퀘스트 깨고 나면 채팅 알림으로 FM 절차를 알려주는 거지(여기에 학교 우체국 사진 추가해서)"):
  //   투어 한 칸이나 퀘스트를 끝내면 정송윤 선배가 개인톡으로 실제 사진·위치·운영시간·이용 절차를 보낸다. 카드마다 한 번
  sendCard(key) {
    const s = this.s, P = key && PLACE_CARDS[key];
    if (!P || !s.chat || (s.cardsSent ||= {})[key]) return;
    s.cardsSent[key] = 1;
    setTimeout(() => this.story.phone({ from: 'senior', text: P.say, place: key }), 2600);
  }
  acceptSide(q) {
    this.s.sideOn = q.id;
    this.toast(`📌 서브 퀘스트 수락: ${q.title}`);
    if (q.id === 'dungeon') { startDungeon(this); return; } // 후문던전은 수락하면 바로 회기역으로 (아이디어.md, 학교생활 앱·후문 F 단추와 같게)
    const d = this.sideDest(q);
    if (d) this.setDest(d); else this.refreshHUD();
    const kind = q.goal.did?.startsWith('meet_') ? q.goal.did.slice(5) : null; // 번개 퀘스트: 동기가 바로 휴대폰으로 연락 (chat.questInvite)
    if (kind) { if (!this.s.chat) this.chat.join(true); this.chat.questInvite(kind); }
    const P = q.target?.startsWith('place:') && this.placeById[q.target.slice(6)];
    this.sideLatch = null;
  }
  // 수락한 서브 퀘스트 장소에 들어서면 그 장면을 바로 시작한다. 시각·요일 조건 없이
  // (사용자 2026-12-07 "퀘스트 수락하면 가게 앞으로 가면 다 카메라 시점 변하면서 그에 맞는 화면 연출", "시간 조건 있는 것들 걍 없애줘").
  // 번개 퀘스트는 그 자리에서 동기들을 부른다 (단톡방에 오는 번개는 따로 그대로)
  //   update 가 0.25초마다 본다: 그 장소 안에 있고 다른 장면·창이 없으면 한 번 시작 (나갔다 다시 오면 또). 시작했으면 true
  //   여러 곳을 가는 퀘스트는 칸이 넘어가면 같은 장소여도 다시 (대동제 준비: 자주터에서 동아리에 들면 바로 부스 장면)
  sideTick() {
    const q = SIDE_QUESTS.find((o) => o.id === this.s.sideOn), P = q && this.sidePlace(q);
    if (!P || !this.zoneOf.get(P.id)) { this.sideLatch = null; return false; }
    const key = q.goal.parts ? `${P.id}#${this.questParts(q).filter((o) => o.done).length}` : P.id;
    if (this.sideLatch !== key && this.sideArrive(P)) { this.sideLatch = key; return true; }
    return false;
  }
  // 노란 원 (사용자 2026-12-07 "원에 다가가면 알아서 넘어가게 (지금 입학식 대강당처럼) … 모든 노란원에 대해"): 원에 들면 F 없이 바로.
  //   주 퀘스트·이야기 단계가 할 일을 정해 두었으면 그 단추를 바로 누르고, 아니거나 지금 못 하면 F 를 누른 것처럼 그 자리 메뉴를 연다.
  //   사람 원은 말을 걸고, 번개 가게는 동기를 부르고, 지도에서 고른 곳은 도착하면 그곳 메뉴. 원에서 나갔다 다시 오면 또. 서브 퀘스트 원은 sideTick
  ringTick() {
    const d = this.dest, p = this.player.pos;
    if (this.waypoint && !d?.side) { // 파란 원: 지도에서 고른 곳, 번개 가게 (chat.js). 서브 퀘스트 파란 원은 sideTick
      const R = d?.name === '고른 곳' ? 8 : 3, near = Math.min(...[this.waypoint, ...(d?.doors || [])].map(([x, z]) => Math.hypot(x - p.x, z - p.z)));
      if (near <= R && !this.ringBusy()) {
        const P = d && (d.kind === 'bld' ? this.placeOfBuilding(d.name) : d.kind === 'place' ? this.places.find((o) => o.name === d.name) : null);
        this.clearDest(`${d ? d.name + '에 ' : '목적지에 '}도착했어요`);
        this.ringDo({ P });
        const t2 = this.targetPos(); // 같은 자리가 노란 원이기도 하면 메뉴를 닫은 뒤 또 열지 않게
        if (t2) this.ringLatch = this.ringGoal(t2)?.key;
        return;
      }
    }
    const tg = this.targetPos(); // 노란 원: 주 퀘스트
    if (!tg) { this.ringLatch = null; return; }
    const dist = Math.hypot(tg[0] - p.x, tg[1] - p.z);
    if (dist > 4) { this.ringLatch = null; return; }
    const g = this.ringGoal(tg);
    if (!g || dist > 3 || this.ringLatch === g.key || this.ringBusy()) return;
    if (this.ringDo(g)) this.ringLatch = g.key;
  }
  ringBusy() { return this.cineOpen || this.modalOpen || this.mapOpen || this.story.busy || this.chat.busy || this.chat.on || this.photo.on || raceOn(); } // 따릉이 경주 중엔 길 위 원이 수업·메뉴를 열지 않게 (bike_race.js)
  // 주 퀘스트 원이 기다리는 일: { key, P: 원 자리의 장소, types: 할 행동들, npc: 말 걸 사람 }
  ringGoal(tg) {
    const s = this.s, q = MAIN_QUESTS[s.quest];
    if (!q) return null;
    let t = q.target, types = q.goal.action ? [q.goal.action] : null;
    if (t === 'story') {
      const step = this.story.step;
      t = step?.target; types = step?.on?.action ? [step.on.action] : null;
      if (!t || Array.isArray(t)) return null; // 자리 도착 단계(입학식 대강당 문)는 story.js 가 한다
    }
    if (q.goal.tour) { const i = this.questParts(q).findIndex((o) => !o.done && this.partPos(o.at)); types = i >= 0 ? q.goal.tour[i] : null; }
    if (t === 'college') types = ['class'];
    if (q.goal.parts && this.questParts(q).find((o) => !o.done && this.partPos(o.at))?.at === 'college') types = ['class'];
    const key = `${s.quest}.${s.story?.step ?? ''}.${types?.join() ?? ''}`;
    if (typeof t === 'string' && t.startsWith('npc:')) return { key: `${key}.${t}`, npc: t.slice(4) };
    const P = this.places.find((o) => Math.hypot(o.spot[0] - tg[0], o.spot[1] - tg[1]) < 0.5);
    return { key: `${key}.${P?.id}`, P, types };
  }
  ringDo({ P, types, npc }) {
    const c = this.current;
    if (npc) { if (c?.kind === 'npc' && c.ref.id === npc) { this.interact(); return true; } return false; }
    if (c?.kind === 'meet') { this.interact(); return true; } // 번개 가게: 동기 부르기
    if (c?.kind === 'bill') { this.interact(); return true; } // 빌넣: 교수님 연구실 문 두드리기 (sugang.js)
    if (P && types?.includes('class') && this.examWait()) { this.examSkip(P); return true; } // 시험 주 전: 수업을 자동으로 시작하지 않고 시험 주로 넘어갈지 묻는다
    if (P && types?.length) {
      const want = types.map((t) => RING_BTN[t] || t);
      const btn = (want.includes('class') || want.includes('teampt') ? this.classButtons([P]).filter((b) => b.cls === 'primary') : [])
        .concat(P.actions.filter((a) => want.includes(a.type)).map((a) => this.actionButton(P, a))).find((b) => !b.disabled);
      if (btn) { btn.onClick(); return true; }
      const F = this.fun, ev = [F.fair, F.evOpen() && F.ev].find((e) => e?.P === P); // 동아리 박람회처럼 그 장소에 선 행사 (events.js)
      if (ev) { F.interact({ type: 'event', fair: ev === F.fair, x: this.player.pos.x, z: this.player.pos.z }); return true; }
    }
    if (P && (P.actions.length || this.classButtons([P]).length)) { this.placeMenu(this.nearPlaces.includes(P) ? this.nearPlaces : [P]); return true; }
    if (c?.kind === 'fun') { this.interact(); return true; } // 지도에서 고른 오늘 행사
    return false;
  }
  sideArrive(P) {
    const s = this.s, q = SIDE_QUESTS.find((o) => o.id === s.sideOn);
    if (!q || s.side?.[q.id] != null || this.sidePlace(q) !== P || this.cineOpen || this.modalOpen || this.mapOpen || this.story.busy || this.chat.busy || this.chat.on || this.photo.on) return false;
    if (!s.chat) this.chat.join(true); // 동기와 함께하는 장면은 단톡방이 있어야
    const kind = q.goal.did?.startsWith('meet_') ? q.goal.did.slice(5) : null;
    if (kind) { this.chat.meet(kind); return true; }
    if (q.id === 'starlight') { this.starlightScene(); return true; }
    if (q.id === 'dungeon') { startDungeon(this); return true; }
    if (q.id === 'jjakseon' || q.id === 'jjakhoo') { runJjak(this, P, q.id === 'jjakhoo'); return true; } // 짝선짝후 (story_jjak.js, 사용자 2026-12-10)
    if (q.id === 'deptnight') { runNight(this); return true; } // ○○인의 밤 (story_night.js, 사용자 2026-12-10)
    if (q.id === 'trace1918') { runTrace(this); return true; } // 1918년의 흔적: 지금 칸의 장소에서 그 장면 (story_trace.js)
    if (q.id === 'festprep') { runFestPrep(this); return true; } // 대동제 준비 (story_festprep.js)
    if (q.id === 'oldbook') { runBook(this, P); return true; } // 선배한테 교재 받기: 중앙도서관 앞에서 정송윤 선배 (story_book.js, 사용자 2026-12-10)
    const a = P.actions.find((o) => o.type === SIDE_ACT[q.id]);
    if (!a) return true;
    const b = this.actionButton(P, a);
    if (b.disabled) { if (b.sub) this.toast(b.sub); return true; }
    b.onClick();
    return true;
  }
  // 별빛 영화제: 잔디 계단에서 스크린을 보며 상영 시각(밤 8시)까지 시간을 빨리 감는다
  async starlightScene() {
    const D = this.cine, L = this.starlight, h0 = this.hour;
    if (!L?.screenPos) return;
    D.begin();
    await D.fade(true, { ms: 600 });
    const sp = L.screenPos, n = L.screenN, ex = sp.x + n.x * 24, ez = sp.z + n.z * 24, gy = this.world.groundAt(ex, ez);
    D.frame(new THREE.Vector3(ex, gy + 2.2, ez), sp);
    await D.fade(false, { ms: 800 });
    if (!(h0 >= 20 && h0 < 22)) { const dh = (20.05 - h0 + 24) % 24; await D.timeLapse(h0, h0 + dh, 5000); this.advance(Math.round(dh * 60)); }
    await D.caption('🎬 별빛 영화제', { sub: '하늘못 데크 앞 잔디 계단 · 야외 상영', ms: 3500 });
    await new Promise((r) => setTimeout(r, 2500));
    await D.fade(true, { ms: 600 });
    const p = this.player; p.pos.set(ex, gy, ez); p.heading = Math.atan2(sp.x - ex, sp.z - ez); p.sync();
    D.end();
    await D.fade(false, { ms: 600 });
    this.save();
  }
  completeQuest() {
    const s = this.s, q = MAIN_QUESTS[s.quest];
    const r = q.reward || {};
    s.quest++;
    const nq = MAIN_QUESTS[s.quest]; // 다음 단계가 행사면 단톡방 방장이 한 번 알린다 (content.js say)
    this.sendCard(QUEST_CARDS[q.id]); // 끝낸 퀘스트의 실제 장소·절차 카드 (placeinfo.js)
    if (nq?.say && s.chat) this.chat.queue(s.t + 2, 'dakyung', nq.say, { keep: true });
    if (q.id === 'fest' && !festDate(dateOfDay(this.day))) s.flags.festYear = dateOfDay(this.day).year; // 퀘스트로 축제를 한 해엔 달력상 축제일에 다시 열지 않는다 (events.js eventOf)
    if (MAIN_QUESTS[s.quest]?.goal.club || MAIN_QUESTS[s.quest]?.id === 'fest') this.fun.reroll(); // 대동제 차례가 되면 바로 축제 무대가 선다
    if (MAIN_QUESTS[s.quest]?.goal.story) setTimeout(() => this.story.begin(), 2600); // 다음 이야기 장 (story.js)
    const parts = r.xp ? `+${r.xp} XP` : ''; // 퀘스트 보상은 경험치만 (사용자 2026-12-09)
    setTimeout(() => {
      this.toast(`🏁 퀘스트 완료: ${q.title} ${parts ? `(${parts})` : ''}`, 'gold quest');
      if (r.xp) this.gainXP(r.xp);
      const next = MAIN_QUESTS[s.quest];
      if (next) setTimeout(() => this.toast(`새 퀘스트: ${next.title}`), 1200);
      this.checkQuest();
      this.save();
    }, 350);
  }
  rollDaily() {
    const s = this.s;
    if (!s || s.daily.day === this.day) return;
    s.daily = { day: this.day, tasks: [], visited: [] }; // 오늘의 할 일은 없앴다 (12-07): 퀘스트는 본·서브만, 지나가다 고양이를 쓰다듬으면 보상
    if (this.mainQuest()?.id === 'teampt') reschedulePT(this); // 팀플 발표 날을 놓쳤으면 다음 수업 날로 (story_team.js)
    const L = s.flags.itLoan; // IT Help Center 에서 빌린 노트북·태블릿: 30일이 지나면 반납 (uoslife.js)
    if (L && this.day >= L.due) { delete s.inv[L.kind]; s.flags.itLoan = null; this.toast(`💻 ${L.name} 대여 30일이 끝나 IT Help Center에 반납했어요`); }
    this.chat?.daily(); // 단톡방: 오늘의 공지·수다·번개
    jongAgain(this); // 종강총회를 놓쳤으면 다시 부른다 (story_end.js)
  }

  // 노란 원 자리 = 주 퀘스트 목표 (파란 원은 this.waypoint)
  targetPos() {
    const s = this.s, q0 = MAIN_QUESTS[s.quest];
    if (!q0) return null;
    let q = q0;
    if (q0.target === 'story') { // 이야기 퀘스트: 지금 단계의 목표 (story.js)
      const t = this.story.target();
      if (!t || Array.isArray(t)) return t;
      q = { target: t };
    }
    const p = this.player.pos;
    if (q.target === 'tour' || q.target === 'parts') { // 끝나지 않은 칸 가운데 길 안내할 곳이 있는 첫 칸
      for (const part of this.questParts(q)) { if (part.done) continue; const t = this.partPos(part.at); if (t) return t; }
      return null;
    }
    if (q.target.startsWith('npc:')) { const pp = this.people.list.find((o) => o.id === q.target.slice(4)); return pp ? [pp.x, pp.z] : null; }
    if (q.target.startsWith('place:')) { const P = this.placeById[q.target.slice(6)]; return P ? P.spot : null; }
    if (q.target === 'prof') return greetProf(this).P?.spot || null; // 1장 '학과 교수님께 인사': 교수님 연구실 건물 (story_freshman.js)
    const nearest = (list) => list.sort((a, b) => Math.hypot(a.spot[0] - p.x, a.spot[1] - p.z) - Math.hypot(b.spot[0] - p.x, b.spot[1] - p.z))[0]?.spot || null;
    if (q.target === 'college') {
      const nc = this.nextClass(), P = nc && this.placeOfBuilding(nc.e.b);
      if (P) return P.spot;
      const sub = deptOf(s).subjects[0];
      return nearest(this.places.filter((P) => P.actions.some((a) => a.type === 'lecture' && a.subject === sub)));
    }
    if (q.target === 'stamp') return nearest(this.places.filter((P) => P.stamp && !s.stamps[P.id]));
    if (q.target === 'food') return nearest(this.places.filter((P) => P.food && !s.food?.[P.food])); // 아직 안 먹어 본 가장 가까운 맛집 (2장 '맛집 수첩 채우기')
    return null;
  }
  // 퀘스트 칸의 길 안내 자리 (questParts 의 at)
  partPos(at) {
    const s = this.s;
    if (!at) return null;
    if (at === 'team') { // 팀플: 발표 날이 잡혔으면 그 수업 건물, 아니면 중앙도서관 스터디룸
      const T = s.flags?.team, e = T && !T.done && s.tt.list.find((o) => o.name === T.course);
      return (e && this.placeOfBuilding(e.b)?.spot) || this.placeById.lib?.spot || null;
    }
    if (at === 'college') { const nc = this.nextClass(), P = nc && this.placeOfBuilding(nc.e.b); return P?.spot || null; } // 기말고사: 다음 수업 건물
    if (at === 'jong') { const inv = this.chat?.invite(); return inv?.kind === 'jong' && inv.st === 'go' ? this.placeById[placeOf(MEETS.jong)]?.spot || null : null; }
    if (at === 'office') return this.placeById[officeOf(this).place]?.spot || null; // 행정 투어 '우리 학과 사무실': 학과마다 다른 건물 (errands.js)
    return this.placeById[at]?.spot || null;
  }
  // 개발자 모드 (사용자 2026-12-07: 새 게임 이름을 '개발자'로 하면 엔터만 눌러 주 퀘스트를 계속 깬다, 시험용).
  //   이야기 장은 연출 없이 끝낸 것으로, 다음 단계가 기대는 기록(학생증, 팀플 역할)은 채운다
  devSkip() {
    const s = this.s, q = this.mainQuest(), st = this.story;
    if (!q) { this.toast('🛠️ 주 퀘스트를 다 깼어요'); return; }
    if (st.busy) return;
    if (q.goal.story && s.story) { s.story.done = true; st.placeCast(null); st.clearStage(); st.hideGoal(); }
    if (q.id === 'ceremony') this.chat.join(); // 입학식 끝에 들어가는 단톡방 (story_ceremony.js) — 건너뛰어도 💬 단추가 생기게
    if (q.id === 'story1') { s.inv.idcard ||= 1; s.flags.teamRole ||= '자료 조사'; }
    this.toast(`🛠️ 개발자: '${q.title}' 건너뜀`);
    this.completeQuest();
    this.refreshHUD(); this.save();
  }
  // 개발자 모드: 큰 지도를 누른 곳으로 순간이동 (사용자 2026-12-07). 장소는 그 문 앞, 건물은 출입구, 벽·물 안이면 가장 가까운 빈자리
  devWarp(x, z, name) {
    const W = this.world, p = this.player, free = (a, b) => W.terrain.inBounds(a, b, 10) && !W.isBlocked(a, b, 0.4);
    if (!free(x, z)) {
      let f = null;
      for (let r = 1; r <= 40 && !f; r++) for (let i = 0; i < 16; i++) { const a = x + Math.cos(i * Math.PI / 8) * r, b = z + Math.sin(i * Math.PI / 8) * r; if (free(a, b)) { f = [a, b]; break; } }
      if (!f) { this.toast('🛠️ 거기는 갈 수 없어요'); return; }
      [x, z] = f;
    }
    if (p.seat) p.standUp();
    p.pos.set(x, W.groundAt(x, z, W.terrain.heightAt(x, z) + 0.5), z); p.vy = 0; p.speed = 0; p.sync(); // 땅 높이에 (옥상 데크가 아니라)
    this.cam.target.set(x, p.pos.y + 1.6, z);
    this.closeMap();
    this.toast(`🛠️ 순간이동: ${name}`);
  }
  // 행사 단추가 열렸나: 날짜·시각 없이, 그 행사가 주 퀘스트 차례가 된 뒤로는 장소에 가면 (사용자 2026-12-07)
  evOpen(type) { const i = MAIN_QUESTS.findIndex((q) => q.goal.action === type); return i < 0 || this.s.quest >= i; }
  // 주 퀘스트 한 줄 설명: 칸이 있으면 다음 칸과 진행
  questDesc(q) {
    const parts = this.questParts(q);
    // '다음' = 노란 화살표가 가리키는 칸 (targetPos 와 같은 규칙: 길 안내할 곳이 있는 첫 칸, 없으면 첫 칸). 예전엔 화살표는 자취방인데 글은 '방학 활동'이라 헷갈렸다 (사용자 2026-12-08)
    if (parts) { const next = parts.find((o) => !o.done && o.at && this.partPos(o.at)) || parts.find((o) => !o.done); return next ? `다음: ${next.name} (${parts.filter((o) => o.done).length}/${parts.length})` : q.desc; }
    return q.desc;
  }
  // 퀘스트 보기 (Q·📋): 주 퀘스트는 순서대로, 서브는 언제든. 글씨 2배 (사용자 2026-12-08 '서브 퀘스트 보기', 12-09 Q 로 합침)
  openQuestList() {
    const s = this.s;
    const row = (icon, t, sub) => `<div class="tt-item"><div>${icon} <b>${esc(t)}</b>${sub ? `<br><small>${sub}</small>` : ''}</div></div>`;
    // 주 퀘스트: 지금 것만 크게, 전체 순서는 한 단락으로 (17줄을 크게 늘어놓으면 서브 퀘스트가 한참 아래로 밀렸다)
    const cur = MAIN_QUESTS[s.quest], parts = cur && this.questParts(cur);
    const main = (cur ? row('▸', cur.title, esc(this.questDesc(cur)) + (parts ? `<br>${parts.map((o) => `${o.done ? '✓' : '○'} ${esc(o.name)}`).join('<br>')}` : '')) : '')
      + `<p class="muted small" style="margin:6px 4px 0;line-height:1.7">${MAIN_QUESTS.map((q, i) => `${i < s.quest ? '✓' : i === s.quest ? '▸' : '○'} ${esc(q.title)}`).join(' · ')}</p>`;
    // 하고 있는 서브 퀘스트에 칸이 있으면 주 퀘스트처럼 '다음:'과 칸 목록 (1918년의 흔적·대동제 준비, 사용자 2026-12-10)
    const sideSub = (q) => { const sp = s.sideOn === q.id && s.side?.[q.id] == null && this.questParts(q); return sp ? `${esc(this.questDesc(q))}<br>${sp.map((o) => `${o.done ? '✓' : '○'} ${esc(o.name)}`).join('<br>')}` : esc(q.desc); };
    const side = SIDE_QUESTS.map((q) => row(s.side?.[q.id] != null ? '✓' : s.sideOn === q.id ? '▸' : q.now?.(this) ? '!' : '○', q.title, sideSub(q)).replace('<div class="tt-item">', `<div class="tt-item side-row" data-side="${q.id}">`)).join('');
    this.modal('📋 퀘스트', `<h4 style="margin:4px 0">주 퀘스트 · 순서대로 모두</h4><div class="tt-list big">${main}</div><h4 style="margin:14px 0 4px">서브 퀘스트 · 언제든 (! 지금 할 수 있어요 · 누르면 수락·길 안내)</h4><div class="tt-list big">${side}</div>`, [{ label: '닫기' }], { wide: true });
    $('m-body').onclick = (e) => { const r = e.target.closest('[data-side]'); if (r) this.openSide(r.dataset.side); };
  }

  // ---------------------------------------------------------- HUD
  refreshHUD() {
    const s = this.s;
    if (!s) return;
    const col = COLLEGES.find((c) => c.id === s.college);
    $('p-name').textContent = s.name;
    const ttl = currentTitle(s);
    $('p-id').textContent = `「${ttl.name}」`; // 이름 옆에 레벨 칭호
    $('p-id').title = `${ttl.desc} · 학번 ${s.sid}`;
    const year = this.catalog.yearOf(s);
    $('p-college').textContent = `${deptOf(s).name} ${s.graduated ? '졸업생' : `${year}학년`}`;
    $('p-college').title = col.name;
    $('t-lv').textContent = `Lv.${s.lv}`;
    $('b-xp').style.width = `${(s.xp / this.xpNeed()) * 100}%`;
    $('t-xp').textContent = `${s.xp}/${this.xpNeed()}`;
    $('t-money').textContent = won(s.money);
    $('t-credit').textContent = `${s.credits}학점`;
    $('t-gpa').textContent = `평점 ${s.gc ? (s.gp / s.gc).toFixed(2) : '-'}`;
    $('c-time').textContent = this.timeText();
    $('c-date').textContent = this.dateText();
    // 주 퀘스트 칸은 늘 주 퀘스트 (사용자 2026-12-07 "주 퀘스트는 계속 유지 … 노란색으로"). 서브·번개·지도 길 안내는 아래 서브 칸에 파랑으로
    const q = MAIN_QUESTS[s.quest], sq = q?.target === 'story' ? this.story.hud() : null, p = this.player.pos;
    if (sq) { $('q-title').textContent = noEmoji(sq.title); $('q-desc').textContent = noEmoji(sq.desc); }
    else {
      $('q-title').textContent = q ? noEmoji(q.title) : '모든 퀘스트 완료!';
      $('q-desc').textContent = q && q.goal.action === 'class' && !s.tt.list.length ? '먼저 정문 앞 레드포스 PC방에서 수강신청을 하고, 수업 시간에 강의 건물로 가세요' : q ? this.questDesc(q) : '자유롭게 캠퍼스 생활을 즐겨 보세요.';
    }
    const tg = this.targetPos();
    $('q-dist').textContent = tg ? `목표까지 ${fmtDist(Math.hypot(tg[0] - p.x, tg[1] - p.z))} · 노란 화살표를 따라가요` : '';
    // 서브 칸: 하고 있는 것만, 주 퀘스트와 같은 모양 (제목 크게 → ◆ 설명 → 목표까지 거리 · 파란 화살표). 하는 게 없으면 칸째 안 보인다.
    //   전체 퀘스트 보기·서브 수락은 Q·📋 (사용자 2026-12-09 "기본은 서브 퀘스트는 화면에 안 보이는 거지 … 주퀘스트랑 디자인 같게"). 줄을 누르면 길 안내·그만두기 창
    const d = this.dest, on = SIDE_QUESTS.find((o) => o.id === s.sideOn && s.side?.[o.id] == null);
    const far = this.waypoint ? `목표까지 ${fmtDist(this.route ? this.route.len : Math.hypot(this.waypoint[0] - p.x, this.waypoint[1] - p.z))} · 파란 화살표를 따라가요` : '';
    const meet = this.chat?.sideLine(), bill = this.sugang?.sideLine();
    const rows = [
      on && { t: on.title, sub: on.goal.parts ? this.questDesc(on) : on.desc, far: d?.side === on.id ? far : '', attr: ` data-side="${on.id}" title="누르면 길 안내·그만두기"` }, // 칸이 있으면 '다음: … (k/n)'
      meet && !on?.goal.did?.startsWith('meet_') && { t: meet.title, sub: meet.desc, far: d?.meet ? far : '' }, // 번개 서브 퀘스트를 수락해 온 연락이면 위 줄과 같다
      bill && { t: bill.title, sub: bill.desc, far: d?.bill ? far : '', attr: ' data-bill="1" title="누르면 길 안내"' },
      d && !d.side && !d.meet && !d.bill && { t: `📌 ${d.short || d.name}(으)로 길 안내`, sub: "지도(M)에서 '길 안내 끄기'로 끝내요", far },
    ].filter(Boolean);
    // 줄 모양이 바뀔 때만 다시 그리고, 걷는 동안 바뀌는 거리 글자는 제자리에서 바꾼다
    //   (통째로 다시 그리면 누르는 사이 줄이 새것으로 바뀌어 클릭이 씹혔다, 사용자 2026-12-08 "서브 퀘스트 보기가 안 눌려")
    const ul = $('side'), shape = rows.map((r) => `<li class="sq"${r.attr || ''}><div class="sq-title">${esc(noEmoji(r.t))}</div><div class="sq-desc">${esc(noEmoji(r.sub))}</div><div class="sq-dist"></div></li>`).join('');
    if (shape !== this._sideH) { this._sideH = shape; ul.innerHTML = shape; }
    ul.querySelectorAll('.sq-dist').forEach((el, k) => { if (el.textContent !== rows[k].far) el.textContent = rows[k].far; });
    const tb = this.ttBar();
    if (tb.html !== this._ttb) { this._ttb = tb.html; $('tt-bar').innerHTML = tb.html; } // 바뀔 때만 (0.25초마다 다시 쓰면 마우스 올린 설명이 깜빡인다)
    $('tt-head').textContent = tb.head;
    this.menuGuide(); // 오른쪽 아래 메뉴 단추 안내 테
  }

  // 퀘스트 칸 접기·펼치기. v 가 없으면 뒤집는다. 접은 상태는 다음에 열 때도 그대로
  foldQuest(v) {
    const on = v == null ? !$('quest').classList.contains('folded') : v === '1' || v === true;
    $('quest').classList.toggle('folded', on);
    $('q-fold').setAttribute('aria-label', on ? '퀘스트 펼치기' : '퀘스트 접기');
    try { localStorage.setItem('uos.questFold', on ? '1' : '0'); } catch { /* 저장 공간 없음 */ }
  }

  toast(text, cls = '') {
    const el = document.createElement('div');
    el.className = `toast ${cls}`;
    el.textContent = noEmoji(text);
    if (cls.includes('gold')) sfx.play('chime'); // 도장·업적·퀘스트 같은 금색 알림
    $('toasts').appendChild(el);
    while ($('toasts').children.length > 4) $('toasts').firstChild.remove();
    setTimeout(() => el.remove(), cls.includes('quest') ? 6700 : cls.includes('bond') ? 5300 : 3300); // 퀘스트 알림은 2초 더 (사용자 2026-12-08), 친해졌다는 알림도 2초 더 (사용자 2026-12-09)
  }

  // 지역 제목 카드 (checkZones 가 캠퍼스에 들어올 때 부른다): 큰 이름과 작은 글이 잠깐 떴다가 사라진다. 모양은 style.css 맨 끝
  areaCard(title, sub) {
    let el = $('area-card');
    if (!el) { el = document.createElement('div'); el.id = 'area-card'; document.body.appendChild(el); }
    el.innerHTML = `<b>${esc(title)}</b><small>${esc(sub)}</small>`;
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    clearTimeout(this.areaT);
    this.areaT = setTimeout(() => el.classList.remove('on'), 3600);
  }

  // ---------------------------------------------------------- 대화창
  modal(title, html, buttons = [], opt = {}) {
    $('m-title').textContent = noEmoji(title);
    $('m-body').innerHTML = html;
    $('m-body').onclick = null;
    const mb = $('modal').querySelector('.modal-box');
    mb.classList.toggle('wide', !!opt.wide);
    mb.classList.toggle('sys', !!opt.sys); // Esc 메뉴: 왼쪽 목록 + 오른쪽 내 정보 (look_c.css)
    // opt.bg: 미리 흐리게 만든 작은 가게 사진 (placeinfo.js shopBg) 을 어둡게 덮어 깐다. 다음 창을 열면 지워진다
    mb.style.background = opt.bg ? `linear-gradient(rgba(10,12,16,.55), rgba(10,12,16,.8)), url('${opt.bg}') center / cover` : '';
    mb.scrollTop = 0;
    const box = $('m-btns');
    box.innerHTML = '';
    for (const b of buttons) {
      const el = document.createElement('button');
      el.className = `btn ${b.cls || ''} ${this.guideClass(b)}`.trim(); // 퀘스트 단추 안내 테 (guideClass)
      el.innerHTML = `<span>${b.raw ? b.label : esc(noEmoji(b.label))}</span>${b.sub ? `<small>${esc(noEmoji(b.sub))}</small>` : ''}`;
      el.disabled = !!b.disabled;
      el.onclick = () => {
        if (!b.keep) this.closeModal();
        b.onClick?.(el);
        this.refreshHUD();
      };
      box.appendChild(el);
    }
    // 기본 단추(엔터·스페이스로 누름): '다음·확인' 단추, 없으면 첫 번째 강조 단추. 지우기 같은 단추(nokey)는 빼서 실수로 눌리지 않게
    const bs = [...box.children].filter((b) => !b.disabled);
    (bs.find((b) => b.matches('.next')) || bs.find((b) => b.matches('.primary:not(.nokey)')))?.classList.add('def');
    $('modal').querySelector('[data-close]').style.visibility = opt.noClose ? 'hidden' : 'visible';
    this.modalNoClose = !!opt.noClose;
    $('modal').classList.remove('hidden');
    $('prompt').classList.add('hidden');
    this.modalOpen = true;
  }
  closeModal() {
    if (this.modalNoClose && this.modalOpen) return;
    $('modal').classList.add('hidden');
    this.modalOpen = false; this.browseModal = false; this.modalKey = null;
  }
  // 자동 따라가기 중에도 보면서 걸을 수 있는 창 (가방·시간표·도장판: update browse). 그 창에서 넘어간 다음 쪽도 닫을 때까지 같다
  browseOpen(fn, key = null) { fn(); this.browseModal = this.modalOpen; this.modalKey = this.modalOpen ? key : null; } // key: 연 단축키 (다시 누르면 닫는다)
  forceCloseModal() { this.modalNoClose = false; this.closeModal(); }

  // ---------------------------------------------------------- 수강신청, 시간표
  placeOfBuilding(b) { return this.places.find((P) => [].concat(P.b || []).includes(b)); }
  // 10분 연강 타임어택 (docs/아이디어.md "10분 연강 타임어택 & 건물 관통 엘리베이터 지름길"): 수업이 끝났는데 20분 안에 다른 건물에서
  //   내 수업이 시작하면, 그동안 시계를 4배 느리게 돌리고(update) 화면 위에 남은 시간을 띄운다. 그 건물에 닿으면 세이프·지각을 알린다
  startRush(prev) {
    const s = this.s, wd = this.weekday, m = Math.floor(this.minuteOfDay);
    if (wd >= 5 || examOf(this.day)) return;
    let best = null;
    for (const e of s.tt.list) {
      if (e.done || e === prev || e.b === prev.b) continue;
      for (const x of e.days) if (x.d === wd && x.s >= m && x.s - m <= 20 && (!best || x.s < best.x.s)) best = { e, x };
    }
    const P = best && this.placeOfBuilding(best.e.b);
    if (!P?.spot) return;
    s.rush = { name: best.e.name, b: best.e.b, at: this.day * 1440 + best.x.s, place: P.id };
    this.setDest({ ...(this.dests?.find((o) => o.name === P.name) || { name: P.name, x: P.spot[0], z: P.spot[1] }), short: `${P.name} (연강: ${best.e.name})`, rush: 1 });
    setTimeout(() => this.toast(`⏱️ 연강! ${best.x.s - m}분 안에 ${best.e.b}까지 · 큰 건물은 F 로 안을 질러갈 수 있어요`, 'quest'), 600);
  }
  rushTick() {
    const s = this.s, R = s.rush, left = R.at - s.t, el = $('rush');
    if (left < -LATE) { // 수업에 못 들어갈 만큼 늦었다
      s.rush = null; el.classList.add('hidden');
      if (this.dest?.rush) this.clearDest();
      this.toast(`😵 ${R.name} 수업에 너무 늦었어요…`);
      return;
    }
    if (this.nearPlaces?.some((Q) => Q.id === R.place)) {
      s.rush = null; el.classList.add('hidden');
      if (this.dest?.rush) this.clearDest();
      if (left >= 0) { this.toast(`✅ 세이프! ${R.name} 시작 ${Math.ceil(left)}분 전에 도착`, 'good'); this.gainXP(15); }
      else this.toast(`🏃 지각… ${R.name} 시작하고 ${Math.ceil(-left)}분 늦었어요`);
      this.save();
      return;
    }
    const sec = Math.max(0, Math.round(Math.abs(left) * 60));
    el.classList.remove('hidden'); el.classList.toggle('hurry', left < 2);
    el.innerHTML = `⏱️ ${esc(R.b)} ${esc(R.name)}<b>${left < 0 ? '+' : ''}${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}</b><small>${left < 0 ? '수업이 시작했어요! 서둘러요' : '다음 수업까지 · 연강 타임어택'}</small>`;
  }
  // 건물 안으로 질러가기 (같은 아이디어의 "건물 관통 지름길"): 출입구가 25m 넘게 떨어진 건물은 문 앞 F 메뉴에서 반대편 출구로 바로 나간다
  //   (게임 시간 1분). 길 안내 중이면 목적지에 가장 가까운 출구로. 출입구 땅 높이가 다르면 엘리베이터로 오르내린 것으로 친다
  shortcutButtons(list) {
    const me = this.player.pos, W = this.world, out = [], seen = new Set();
    const d2 = (a, x, z) => Math.hypot(a.x - x, a.z - z);
    for (const Q of list) for (const b of [].concat(Q.b || [])) {
      if (seen.has(b)) continue;
      seen.add(b);
      const ds = (W.entrances || []).filter((e) => e.name === b);
      if (ds.length < 2) continue;
      const here = ds.reduce((a, e) => (d2(e, me.x, me.z) < d2(a, me.x, me.z) ? e : a));
      if (d2(here, me.x, me.z) > 9) continue; // 문 앞에서만
      const far = ds.filter((e) => d2(e, here.x, here.z) >= 25 && !e.deck); // 구름다리 2층 문으로는 나가지 않는다 (그 문에서 들어가 1층 문으로 나가는 건 된다)
      if (!far.length) continue;
      const g = this.dest, to = far.reduce((a, e) => (g ? d2(e, g.x, g.z) < d2(a, g.x, g.z) : d2(e, here.x, here.z) > d2(a, here.x, here.z)) ? e : a);
      const hOf = (e) => (e.deck ? e.floor : W.terrain.heightAt(e.x, e.z)), lift = Math.abs(hOf(to) - hOf(here)) > 1.2; // deck: 구름다리 2층 문
      out.push({ label: `${lift ? '🛗 엘리베이터로' : '🚪 건물 안으로'} 반대편 출구까지 질러가기`, sub: `${b} 안을 지나 ${Math.round(d2(to, here.x, here.z))}m 떨어진 출구로 · 1분${this.s.rush ? ' · 연강 지름길!' : ''}`,
        onClick: () => this.shortcut(to, b, lift) });
    }
    return out;
  }
  async shortcut(to, b, lift) {
    const W = this.world, p = this.player, D = this.cine;
    let spot = null;
    for (const r of [2.2, 3, 4.5]) { const x = to.x + to.nx * r, z = to.z + to.nz * r; if (!W.isBlocked(x, z, 0.6)) { spot = [x, z]; break; } }
    if (!spot) { this.toast('이쪽 출구는 막혀 있어요'); return; }
    if (D.playing) return;
    // 건물 안을 지나는 동안 화면을 덮는다: 바로 옮기면 따라가는 카메라가 먼 데서 건물을 뚫고 날아온다. 덮인 동안은 시간이 멈춘다
    D.begin({ bars: false });
    sfx.play(lift ? 'ding' : 'door');
    await D.fade(true, { ms: 300 });
    p.place(spot[0], spot[1], Math.atan2(to.nx, to.nz)); // 타던 따릉이는 그대로 (사용자 2026-12-08: 자전거가 없어지지 않게. D.begin 이 내렸다가 D.end 가 다시 태운다)
    this.advance(1);
    D.end(); // 카메라를 바로 내 등 뒤로
    this.checkZones();
    await D.fade(false, { ms: 450 });
    this.toast(`${lift ? '🛗 엘리베이터 타고' : '🚪'} ${b} 안을 질러 반대편 출구로 나왔어요`);
    this.save();
  }
  // 다음 수업 (지금 출석할 수 있는 것 포함)
  nextClass() {
    const s = this.s, list = s.tt.list.filter((e) => !e.done), m = this.minuteOfDay;
    if (!list.length) return null;
    for (let off = 0; off < 7; off++) {
      const wd = (this.day + off) % 7;
      if (wd >= 5) continue;
      let best = null;
      for (const e of list) for (const x of e.days) {
        if (x.d !== wd || (off === 0 && (m > x.s + LATE || e.last === `${this.day}:${x.s}`))) continue;
        if (!best || x.s < best.x.s) best = { e, x, off };
      }
      if (best) return best;
    }
    return null;
  }
  // 왼쪽 HUD 시간표 막대 (사용자 2026-12-07): 오늘 남은 수업이 있으면 오늘, 없으면 다음 수업 날. 칸 = 수업, 흰 세로 줄 = 지금
  ttBar() {
    const s = this.s;
    if (!this.catalog.ok) return { head: '시간표', html: '' };
    if (!s.tt.list.length) return { head: '시간표', html: '<p class="muted small">아직 수강신청 전이에요 · 정문 앞 레드포스 PC방에서 신청해요</p>' };
    const nc = this.nextClass();
    if (!nc) return { head: '시간표', html: '<p class="muted small">이번 학기 수업을 모두 마쳤어요</p>' };
    const day = this.day + nc.off, wd = day % 7, m = Math.floor(this.minuteOfDay);
    const slots = s.tt.list.flatMap((e, k) => (e.done ? [] : e.days.filter((x) => x.d === wd).map((x) => ({ e, x, k })))).sort((a, b) => a.x.s - b.x.s);
    const h0 = Math.min(9, Math.floor(slots[0].x.s / 60)), h1 = Math.max(18, Math.ceil(Math.max(...slots.map((o) => o.x.s + o.x.dur)) / 60));
    const pct = (min) => ((min - h0 * 60) / ((h1 - h0) * 60)) * 100;
    const blocks = slots.map(({ e, x, k }) => {
      const past = nc.off === 0 && (e.last === `${day}:${x.s}` || m > x.s + LATE);
      return `<i class="${past ? 'past' : ''}" style="left:${pct(x.s)}%;width:${pct(x.s + x.dur) - pct(x.s)}%;--c:${COLORS[k % COLORS.length]}" title="${esc(`${e.name} ${hm(x.s)}~${hm(x.s + x.dur)} · ${e.b} ${e.room}`)}">${esc(e.name)}</i>`;
    }).join('');
    const now = nc.off === 0 && m >= h0 * 60 && m <= h1 * 60 ? `<b class="now" style="left:${pct(m)}%"></b>` : '';
    let ticks = '';
    for (let h = h0; h <= h1; h += 3) ticks += `<em style="left:${pct(h * 60)}%">${h}시</em>`;
    return { head: nc.off === 0 ? '오늘 시간표' : nc.off === 1 ? '내일 시간표' : `${WEEKDAYS[wd]}요일 시간표`, html: `<div class="ttb">${blocks}${now}</div><div class="ttb-t">${ticks}</div>` };
  }
  offerCache(term) {
    if (this._off?.term !== term || this._off.dept !== this.s.dept) this._off = { term, dept: this.s.dept, data: this.catalog.offer(this.s, term) };
    return this._off.data;
  }
  // 이수한 과목번호 (과목마다 마지막 성적, C+ 이하는 재수강할 수 있어서 뺀다)
  passedCodes() { const last = new Map(); for (const h of this.s.tt.hist) if (!h.re) last.set(h.code, h.grade); return new Set([...last].filter(([, gr]) => !RETAKE.has(gr)).map(([c]) => c)); }
  oldGrade(code) { return [...this.s.tt.hist].reverse().find((h) => h.code === code && !h.re); }
  // 담을 수 없는 까닭 ('' = 담을 수 있음, 'in' = 이미 담음)
  whyNot(c, lim, passed) {
    const list = this.s.tt.list, used = list.reduce((a, e) => a + e.cr, 0);
    if (list.some((e) => e.key === c.key)) return 'in';
    if (list.some((e) => e.code === c.code)) return '다른 분반을 담았어요';
    if (passed.has(c.code)) return '이미 이수했어요';
    if (used + c.cr > lim.max) return `학점 초과 (최대 ${lim.max})`;
    const k = list.find((e) => !e.done && clash(e, c));
    if (k) return `시간 겹침: ${k.name}`;
    return '';
  }
  enroll(key, quiet) {
    const off = this.offerCache(this.term);
    const c = [...off.major, ...off.general, ...off.other].find((x) => x.key === key);
    if (!c || this.whyNot(c, this.catalog.limit(this.s), this.passedCodes())) return false;
    this.s.tt.list.push({ ...c, att: 0, pts: 0, done: false, since: this.day, ...(this.oldGrade(c.code) ? { re: true } : {}) });
    if (!quiet) this.toast(`🗓️ ${c.name} (${c.cr}학점) 담았어요`);
    this.emit('action', { type: 'enroll' });
    return true;
  }
  dropCourse(key) {
    const tt = this.s.tt, e = tt.list.find((x) => x.key === key);
    if (!e || e.done) return;
    tt.list = tt.list.filter((x) => x !== e);
    this.toast(`${e.name} 수강을 취소했어요`);
  }
  // 추천 시간표: 교양필수(1학년) + 내 학년 전공(전필 먼저) + 교양선택으로 17학점 안팎
  autoFill() {
    const s = this.s, C = this.catalog, off = this.offerCache(this.term), lim = C.limit(s), year = C.yearOf(s), passed = this.passedCodes();
    const target = Math.min(lim.max, C.rule.std + 1);
    const used = () => s.tt.list.reduce((a, e) => a + e.cr, 0);
    const take = (c) => { if (used() + c.cr <= target && !this.whyNot(c, lim, passed)) this.enroll(c.key, true); };
    const hum = ['soc', 'biz', 'hum', 'art', 'lib'].includes(s.college) || /도시행정|도시사회/.test(s.dept);
    if (year === 1) {
      const want = ['대학글쓰기', '대학영어(R)', hum ? '인문사회AISW기초' : '자연공학AISW기초', 'UOS미래디자인'];
      if (!hum) want.push('대학수학1');
      for (const w of want) { const c = off.general.find((g) => g.name === w && !passed.has(g.code)); if (c) take(c); }
    }
    const mj = off.major.filter((c) => c.yr === year).sort((a, b) => (a.kind === '전필' ? 0 : 1) - (b.kind === '전필' ? 0 : 1));
    for (const c of [...mj, ...off.major.filter((c) => c.yr === year + 1)]) take(c);
    if (s.dept === '자유전공학부') for (const c of off.other) take(c);
    for (const c of off.general.filter((g) => ['인문사회', '창의', '소통', '자연공학'].includes(g.area))) take(c);
    this.toast(`✨ 추천 시간표: ${s.tt.list.length}과목 ${used()}학점`, 'good');
  }
  nextTerm() {
    const target = (this.term + 1) * TERM_DAYS * 1440 + 8.5 * 60;
    this.player.setRiding(false);
    this.advance(target - this.s.t);
    this.save();
  }
  // 학기가 바뀌면: 지난 학기 성적을 정리하고(다음 학기 학점 제한에 쓰인다) 시간표를 비운다
  closeTerm() {
    const s = this.s, tt = s.tt;
    if (tt.term === this.term) return;
    const left = tt.list.filter((e) => !e.done);
    for (const e of left) this.finishCourse(e, { quiet: true, day: tt.term * TERM_DAYS + TERM_DAYS - 1 }); // 기말고사를 못 본 과목도 그 점수(0점)로 성적을 낸다
    const done = tt.list.filter((e) => e.done), drop = left.length;
    if (done.length) {
      const gcr = done.reduce((a, e) => a + e.cr, 0), gp = done.reduce((a, e) => a + e.gpts * e.cr, 0);
      tt.prev = { term: tt.term, cr: done.filter((e) => e.grade !== 'F').reduce((a, e) => a + e.cr, 0), gpa: gcr ? gp / gcr : 0, f: done.filter((e) => e.grade === 'F').length };
    } else tt.prev = null;
    tt.list = []; tt.term = this.term;
    if (this.running) {
      this.toast(`📚 ${this.termText()} 개강! 정문 앞 레드포스 PC방에서 수강신청을 해 주세요`, 'gold');
      if (drop) setTimeout(() => this.toast(`지난 학기 기말고사를 못 본 ${drop}과목은 기말 0점으로 성적이 나왔어요`), 1500);
    }
  }
  openTimetable(view = 'grid', f = this._ttf || { cat: 'major', yr: 0, area: '' }) {
    const s = this.s, C = this.catalog;
    if (!C.ok) { this.modal('🗓️ 시간표', '<p>교과과정 자료(data/courses.json)를 불러오지 못했어요.</p>', []); return; }
    this._ttf = f;
    const term = this.term, list = s.tt.list, lim = C.limit(s), passed = this.passedCodes();
    const used = list.reduce((a, e) => a + e.cr, 0), year = C.yearOf(s);
    // 수강신청·정정은 PC방 안에서만 (사용자 2026-12-07). 밖에서는 시간표와 개설 과목을 보기만 한다
    const pc = this.nearPlaces.some((P) => P.id === 'pcbang' || P.id === 'ark'), PCNOTE = '<p class="muted small">수강신청과 정정(담기·빼기)은 PC방(정문 앞 레드포스 · 회기역 쪽 아크)에서만 할 수 있어요.</p>';
    let html = `<div class="tt-top"><div><b class="${used > lim.max ? 'bad' : ''}">${used}</b> / ${lim.max}학점 <span class="muted small">· 최소 ${C.rule.min} · ${esc(s.dept)} ${year}학년</span></div><div class="muted small">${esc(lim.why)}</div></div>
      <div class="tabs"><button data-tt="grid" class="${view === 'grid' ? 'on' : ''}">내 시간표 (${list.length})</button><button data-tt="reg" class="${view === 'reg' ? 'on' : ''}">수강신청</button></div>`;
    if (view === 'grid') {
      html += gridHTML(list, { wd: this.weekday, m: Math.floor(this.minuteOfDay) });
      html += list.length ? `<div class="tt-list">${list.map((e) => `<div class="tt-item ${e.done ? 'done' : ''}"><div><b>${esc(e.name)}</b> <span class="tag ${/필/.test(e.kind) ? 'req' : ''}">${esc(e.kind)}</span> ${e.cr}학점<br><small>${daysText(e)} · ${esc(e.b)} ${esc(e.room)}</small></div>`
        + `<div class="tt-side">${e.done ? `<span class="grade-s">${e.grade}</span>` : `<small>출석 ${e.att}/${heldOf(e, this.day, Math.floor(this.minuteOfDay))}${e.mid != null ? ` · 중간 ${e.mid}` : ''}</small>${pc ? `<button class="mini" data-drop="${e.key}">취소</button>` : ''}`}</div></div>`).join('')}</div>`
        : `<p class="muted" style="margin-top:10px">${pc ? '아직 담은 과목이 없어요. 수강신청 탭에서 과목을 담거나, 아래 추천 시간표 버튼을 눌러 보세요.' : '아직 신청한 과목이 없어요. 정문 앞 레드포스 PC방에서 수강신청을 해요.'}</p>`;
      if (!pc && list.length) html += PCNOTE;
      html += '<p class="muted small">교과목명, 학점, 개설 학년과 학기는 2026 대학요람 그대로이고 요일, 시각, 강의실은 게임이 정한 가상 배정이에요. 8주차 중간고사, 16주차 기말고사는 그 과목 수업 시간에 그 강의실에서 봐요. 성적은 기말고사 뒤에 나와요 (출석 20, 수업 퀴즈 10, 중간 35, 기말 35. 출석이 3/4 미만이면 F).</p>';
    } else {
      const off = this.offerCache(term);
      const cats = [['major', `전공 ${off.major.length}`], ['general', `교양 ${off.general.length}`], ['other', `${s.dept === '자유전공학부' ? '진학 탐색' : '타과 전공'} ${off.other.length}`]];
      if (!pc) html += PCNOTE;
      html += `<div class="chips">${cats.map(([k, t]) => `<button data-cat="${k}" class="${f.cat === k ? 'on' : ''}">${t}</button>`).join('')}</div>`;
      const AREAS = ['', '교필', '인문사회', '자연공학', '창의', '소통', '외국어', '자기계발', '학문기초'];
      if (f.cat === 'general') html += `<div class="chips sm">${AREAS.map((a) => `<button data-area="${a}" class="${(f.area || '') === a ? 'on' : ''}">${a || '전체'}</button>`).join('')}</div>`;
      else html += `<div class="chips sm">${[0, 1, 2, 3, 4].map((y) => `<button data-yr="${y}" class="${f.yr === y ? 'on' : ''}">${y ? y + '학년' : '전체'}</button>`).join('')}</div>`;
      const rows = off[f.cat].filter((c) => (f.cat === 'general' ? !f.area || (f.area === '교필' ? c.kind === '교필' : c.area === f.area) : !f.yr || c.yr === f.yr));
      html += `<div class="tt-list">${rows.map((c) => {
        const why = this.whyNot(c, lim, passed);
        const meta = c.yr ? ` · ${c.yr}학년` : c.area ? ` · ${esc(c.area)}` : '';
        const re = why !== '이미 이수했어요' && this.oldGrade(c.code);
        return `<div class="tt-item"><div><b>${esc(c.name)}</b> <span class="tag ${/필/.test(c.kind) ? 'req' : ''}">${esc(c.kind)}</span>${re ? ` <span class="tag req">재수강 · 지난 ${re.grade}</span>` : ''} ${c.cr}학점${meta}${c.cat === 'other' ? ` · <span class="muted">${esc(c.dept)}</span>` : ''}${c.sec > 1 ? ' · 2분반' : ''}`
          + `<br><small>${daysText(c)} · ${esc(c.b)} ${esc(c.room)}</small></div><div class="tt-side">${why === 'in' ? '<small class="ok">담았어요 ✓</small>'
          : `${pc ? `<button class="mini ${why ? '' : 'add'}" data-add="${c.key}" ${why ? 'disabled' : ''}>담기</button>` : ''}${why ? `<small class="muted">${esc(why)}</small>` : ''}`}</div></div>`;
      }).join('') || '<p class="muted">조건에 맞는 과목이 없어요.</p>'}</div>`;
    }
    const btns = [];
    if (!list.length && pc) btns.push({ label: '✨ 추천 시간표 채우기', sub: `${year}학년 전공${year === 1 ? ' + 교양필수' : ''}, ${C.rule.std}학점 안팎`, keep: true, onClick: () => { this.autoFill(); this.openTimetable('grid', f); } });
    btns.push({ label: '🎓 졸업사정', sub: '졸업 요건 · 우주공강 · 조교 한마디', type: 'audit', onClick: () => openAudit(this) });
    if (list.length && list.every((e) => e.done)) btns.push({ label: '🖥️ 포털 성적 조회', sub: '평점·재수강·성적 확인 메일', type: 'portal', onClick: () => openPortal(this) },
      { label: '🏖️ 방학 보내기', sub: '을왕리·평택·계절학기·알바 중에 골라요', cls: 'primary', type: 'vacation', onClick: () => (this.s.vac?.term === term ? openVacation(this) : runTermEnd(this)) });
    if (list.length && list.every((e) => e.done)) btns.push({ label: '🏖️ 방학 건너뛰고 다음 학기로', sub: `${this.termText(term + 1)} 첫날 아침`, cls: 'primary', onClick: () => this.nextTerm() });
    this.modal(`🗓️ ${this.termText()} 시간표`, html, btns, { wide: true });
    $('m-body').onclick = (ev) => {
      const t = ev.target.closest('button');
      if (!t || t.disabled) return;
      const box = $('modal').querySelector('.modal-box'), top = box.scrollTop, d = t.dataset;
      if (d.tt) this.openTimetable(d.tt, f);
      else if (d.cat) this.openTimetable('reg', { ...f, cat: d.cat });
      else if (d.yr !== undefined) this.openTimetable('reg', { ...f, yr: +d.yr });
      else if (d.area !== undefined) this.openTimetable('reg', { ...f, area: d.area });
      else if (d.add) { this.enroll(d.add); this.openTimetable('reg', f); box.scrollTop = top; }
      else if (d.drop) { this.dropCourse(d.drop); this.openTimetable('grid', f); box.scrollTop = top; }
      this.refreshHUD();
    };
  }

  openStamps() {
    const s = this.s;
    const st = this.places.filter((p) => p.stamp);
    const got = st.filter((p) => s.stamps[p.id]).length;
    const cats = CATS.map((c) => {
      const m = s.cats[c.id];
      return `<div class="stamp ${m?.met ? 'got' : ''}"><div class="ico">🐱</div>${m?.met ? esc(c.name) : '???'}</div>`;
    }).join('');
    this.modal(`🏅 도장판 ${got}/${st.length}`, `<div class="grid">${st.map((p) => `<div class="stamp ${s.stamps[p.id] ? 'got' : ''}"><div class="ico">${p.icon}</div>${esc(p.name)}</div>`).join('')}</div>
      <p style="margin-top:16px"><b>📒 맛집 수첩</b> <span class="muted small">${Object.keys(s.food || {}).length}/${FOOD_SPOTS.length} · 처음 먹은 집을 적어요</span></p>${Object.entries(FOOD_TYPES).map(([t, label]) => { const L = FOOD_SPOTS.filter((f) => f.type === t); return `<p class="small" style="margin:10px 0 6px">${label} <span class="muted">${L.filter((f) => s.food?.[f.id]).length}/${L.length}</span></p><div class="grid">${L.map((f) => `<div class="stamp ${s.food?.[f.id] ? 'got' : ''}"><div class="ico">${f.icon}</div>${esc(f.name)}<br><small class="muted">${esc(f.area)}</small></div>`).join('')}</div>`; }).join('')}
      <p style="margin-top:16px"><b>고양이 도감</b> <span class="muted small">${Object.values(s.cats).filter((c) => c.met).length}/${CATS.length}</span></p><div class="grid">${cats}</div>${this.fun.stickerHTML()}${achievementsHTML(s, esc)}`, []);
  }
  openBag() {
    const s = this.s;
    const rows = Object.entries(s.inv).filter(([, n]) => n > 0);
    const club = this.fun.club(), ttl = currentTitle(s);
    const bonds = Object.entries(s.bonds || {}).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
    const mates = bonds.length ? `<p class="small">동기 ${bonds.map(([id, n]) => `${esc(CAST[id]?.name || id)} ${'💛'.repeat(Math.min(5, n))}`).join(' · ')}</p>` : '';
    this.modal('🎒 가방', `<p class="muted small">가진 돈 ${won(s.money)} · 학번 ${s.sid}${club ? ` · ${club.icon} ${esc(club.name)} (${esc(club.perk)})` : ''}${ttl ? ` · 칭호 「${esc(ttl.name)}」` : ''}</p>${mates}${rows.length ? '' : '<p class="muted">가방이 비어 있어요.</p>'}`, [
      { label: '📷 앨범', sub: '찍은 사진 보기', keep: true, onClick: () => openAlbum(this) },
      { label: '📱 학교생활', sub: '졸업사정 · 등록금 · 장학 · 다전공 · 공강 맛집 · 후문던전', keep: true, guide: ['nscholar', 'bill', 'major', ...(this.term > 0 ? ['vacation'] : [])], onClick: () => openLife(this) },
      { label: '💘 마음에 드는 사람', sub: s.cc?.end === 'couple' ? `${CAST[s.cc.id].name}${wa(CAST[s.cc.id].name)} 사귀는 중` : s.cc ? `${CAST[s.cc.id].name} · 친해지면 연락이 와요` : '고르면 친해질 때마다 장면이 열려요', keep: true, type: s.cc ? null : 'ccpick', onClick: () => openCC(this) }, // ccpick: 서브 퀘스트 '씨씨' 파란 테
    ].concat(rows.map(([id, n]) => {
      const it = ITEMS[id] || { name: id, icon: '📦' };
      const u = it.use, hugged = u?.daily && s.fun?.hug === this.day;
      const sub = it.lost ? '대학본부 분실물 센터에 맡겨 주세요' : it.loan && s.flags.itLoan ? `반납일 ${dateOfDay(s.flags.itLoan.due).month}월 ${dateOfDay(s.flags.itLoan.due).date}일 · 학생회관 2층 IT Help Center`
        : it.book && s.flags.book ? `${s.flags.book.name} · 정송윤 선배가 물려줌 · 이 과목 시험 준비 +10%` : !u ? '' : u.daily ? (hugged ? '오늘은 이미 썼어요' : '하루 한 번') : u.focus ? '먹기 (다음 공부, 수업 경험치 1.5배)' : '사용하기';
      if (id === 'idcard') return { label: `${it.icon} ${it.name}`, sub: '눌러서 보기', keep: true, onClick: () => showIdCard(this) }; // 학생증 그림 (idcard.js)
      return { label: `${it.icon} ${it.name} × ${n}`, sub, disabled: !u || hugged, keep: true, onClick: () => this.useItem(id) };
    })));
  }
  useItem(id) {
    const s = this.s, it = ITEMS[id], u = it.use;
    if (u.daily) this.fun.F.hug = this.day; else s.inv[id]--;
    if (u.min) this.advance(u.min);
    if (u.focus) { this.fun.F.focus = 1; this.toast(`${it.icon} 달콤하다. 머리가 맑아졌다! 다음 공부, 수업 경험치 1.5배`, 'good'); }
    else this.toast(u.text || `${it.icon} ${it.name} 냠냠!`);
    this.openBag();
  }
  openSystem() {
    const gfx = new URLSearchParams(location.search).get('gfx'), s = this.s, ttl = currentTitle(s), q = MAIN_QUESTS[s.quest];
    // 화면 모양 C (사용자 2026-12-23): 왼쪽 큰 글자 목록, 오른쪽 내 정보 (HUD 에서 뺀 이름·돈·학점이 여기로)
    const card = `<div class="sys-card"><b>${esc(s.name)}</b><span class="sys-ttl" title="${esc(ttl.desc)}">${esc(ttl.name)}</span>`
      + `<p>${esc(deptOf(s).name)} ${s.graduated ? '졸업생' : `${this.catalog.yearOf(s)}학년`} · 학번 ${esc(s.sid)}</p>`
      + `<dl><dt>레벨</dt><dd>Lv.${s.lv} · ${s.xp} / ${this.xpNeed()}</dd><dt>가진 돈</dt><dd>${won(s.money)}</dd>`
      + `<dt>학점</dt><dd>${s.credits}학점 · 평점 ${s.gc ? (s.gp / s.gc).toFixed(2) : '-'}</dd><dt>주 퀘스트</dt><dd>${q ? esc(noEmoji(q.title)) : '모두 완료'}</dd></dl>`
      + '<p class="sys-note">진행은 이 브라우저에 자동 저장돼요. 방문 수를 세지만 이름 같은 개인 정보는 보내지 않아요.<br>지도 © OpenStreetMap contributors (ODbL) · 고도 AWS Terrain Tiles · 3D three.js<br>서울시립대학교 계산지능및데이터분석연구실에서 만들었습니다.</p></div>';
    this.modal('메뉴', card, [
      { label: '계속하기', cls: 'primary' },
      { label: '지금 저장하기', onClick: () => { this.save(); this.toast('저장했어요'); } },
      { label: '업데이트 내역', onClick: () => { this.overlayOpen = true; openChangelog(() => { this.overlayOpen = false; }); } },
      { label: '배경 음악', sub: this.bgm.on ? '켜짐' : '꺼짐', keep: true, onClick: () => { this.bgm.toggle(); this.openSystem(); } },
      { label: '효과음', sub: sfx.on ? '켜짐' : '꺼짐', keep: true, onClick: () => { sfx.toggle(); this.openSystem(); } },
      { label: '개발자에게 한마디', sub: '버그·아이디어', keep: true, onClick: () => openFeedback(this) },
      { label: '계절', sub: SETTING_LABEL(seasonSetting()), keep: true, onClick: () => this.openSeason() },
      { label: '그래픽', sub: gfx === 'low' ? '낮음 · 누르면 높음으로 새로고침' : '높음 · 누르면 낮음으로 새로고침', onClick: () => { this.save(); const u = new URL(location.href); u.searchParams.set('gfx', gfx === 'low' ? 'high' : 'low'); location.href = u; } },
      { label: '처음 화면으로', sub: '저장하고 나가요', onClick: () => this.stop() },
      { label: '처음부터 다시 하기', sub: '저장이 지워져요', cls: 'warn', keep: true, onClick: () => {
        this.modal('정말 지울까요?', '<p>지금까지의 진행이 모두 사라져요.</p>', [
          { label: '지우고 새로 시작', cls: 'primary nokey', onClick: () => { localStorage.removeItem(SAVE_KEY); location.reload(); } },
          { label: '취소' },
        ]);
      } },
    ], { sys: true });
  }

  // 계절 고르기: 자동이면 학사 일정(1학기 3월~6월, 2학기 9월~12월)을 따른다
  openSeason() {
    const d = dateOfDay(this.day), now = seasonSetting();
    const opts = ['auto', ...SEASONS, 'snow', 'rain'];
    this.modal('🍂 계절', `<p class="muted small">오늘은 ${d.month}월 ${d.date}일이에요. 자동으로 두면 학사 일정에 따라 초봄 → 벚꽃 → 봄 → 여름 → 초가을 → 단풍 → 늦가을 → 겨울로 바뀌어요.</p>`,
      opts.map((v) => ({ label: `${v === now ? '✓ ' : ''}${SETTING_LABEL(v)}`, onClick: () => { setSeasonSetting(v); this.refreshHUD(); } })));
  }

  bindUI() {
    document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => { this.closeModal(); this.closeMap(); }));
    $('modal').addEventListener('click', (e) => { if (e.target.id === 'modal') this.closeModal(); });
    $('mapview').addEventListener('click', (e) => { if (e.target.id === 'mapview') this.closeMap(); });
    $('prompt').addEventListener('click', () => this.interact());
    $('minimap-wrap').addEventListener('click', () => this.openMap());
    $('tt-bar').addEventListener('click', () => { if (!this.modalOpen) this.openTimetable(); });
    $('side').addEventListener('click', (e) => {
      if (this.modalOpen || this.cineOpen) return;
      const li = e.target.closest('[data-side]');
      // 자동 따라가기(G) 중에도 멈추지 않고 걸으며 본다 (browseOpen, 사용자 2026-12-09 "g하고 서브 퀘스트 보기 하는데 왜 멈추지?")
      if (li) this.browseOpen(() => this.openSide(li.dataset.side));
      else if (e.target.closest('[data-bill]')) { const bd = this.billDest(); if (bd) this.setDest(bd); }
    });
    $('q-fold').addEventListener('click', (e) => { e.stopPropagation(); this.foldQuest(); });
    this.foldQuest(localStorage.getItem('uos.questFold') ?? (this.input.isTouch ? '1' : '0')); // 휴대폰은 처음에 접어 둔다
    // 휴대폰 메뉴 (look_c.css): 둥근 단추로 목록을 펼치고, 목록에서 고르면 다시 접는다
    $('mb-toggle').addEventListener('click', () => $('menu-btns').classList.toggle('open'));
    document.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => {
      const w = b.dataset.open;
      $('menu-btns').classList.remove('open');
      if (this.photo.on || this.cineOpen) return;
      if (this.chat.on && w !== 'chat') this.chat.close();
      if (w === 'auto') { this.toggleAuto(); return; }
      if (w === 'map') this.openMap(); else if (w === 'camera') { if (!this.modalOpen && !this.mapOpen) this.photo.open(); } else if (w === 'chat') this.chat.on ? this.chat.close() : this.chat.open(); else if (w === 'stamps') this.browseOpen(() => this.openStamps()); else if (w === 'bag') this.browseOpen(() => this.openBag()); else if (w === 'tt') this.browseOpen(() => this.openTimetable()); else if (w === 'quest') this.browseOpen(() => this.openQuestList()); else this.openSystem();
    }));
    this.bindMapGestures();
    $('map-zoom').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-z]'); if (!b) return;
      const z = b.dataset.z;
      if (z === 'in') this.mapZoomBy(1.5); else if (z === 'out') this.mapZoomBy(1 / 1.5); else if (z === 'me') this.mapFitView('me'); else this.mapFitView(z);
    });
    $('map-search').addEventListener('input', (e) => this.searchDest(e.target.value));
    $('map-search').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { const h = this.searchDest(e.target.value); if (h.length) this.pickDest(h[0]); }
      if (e.key === 'Escape') { const had = e.target.value; e.target.value = ''; $('map-results').classList.add('hidden'); e.target.blur(); if (!had) this.closeMap(); }
    });
    $('map-results').addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (b) this.pickDest((this.searchPool || this.dests)[+b.dataset.i]); });
    $('map-clear').addEventListener('click', () => { this.clearDest('길 안내를 껐어요'); $('map-clear').classList.add('hidden'); this.drawBigMap(); });
    addEventListener('resize', () => { if (this.mapOpen) this.drawBigMap(); });
    addEventListener('beforeunload', () => this.save());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.save(); });
  }

  // ---------------------------------------------------------- 지도
  buildMapBase() {
    const t = this.world.terrain, S = 2; // 1m = 2px
    const c = document.createElement('canvas');
    c.width = Math.ceil(t.w * S); c.height = Math.ceil(t.d * S);
    const g = c.getContext('2d');
    const X = (x) => (x - t.x0) * S, Z = (z) => (z - t.z0) * S;
    const path = (pts, close) => { g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); if (close) g.closePath(); };
    g.fillStyle = '#d9d4c7'; g.fillRect(0, 0, c.width, c.height);
    path(this.data.campus, true); g.fillStyle = '#cfe0bf'; g.fill();
    for (const a of this.data.areas) {
      const col = { 'landuse=forest': '#a9c98f', 'natural=wood': '#a9c98f', 'leisure=park': '#bcd9a2', 'leisure=pitch': '#9fcf8a', 'leisure=track': '#d89a85', 'natural=water': '#8cc3e6', 'amenity=parking': '#cfcfcf', 'leisure=garden': '#bcd9a2' }[a.t];
      if (!col) continue;
      path(a.pts, true); g.fillStyle = col; g.fill();
    }
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const r of this.data.roads) {
      const w = { secondary: 12, secondary_link: 7, residential: 6, service: 4, footway: 2, path: 1.6, steps: 2, pedestrian: 4 }[r.t] || 3;
      path(r.pts, false);
      g.strokeStyle = ['footway', 'path', 'steps', 'pedestrian'].includes(r.t) ? '#f3ede2' : '#ffffff';
      g.lineWidth = w * S; g.stroke();
    }
    // 철도: 회색 띠에 흰 토막 (지도 철도 표시), 승강장
    for (const a of this.data.areas) if (a.t === 'landuse=railway') { path(a.pts, true); g.fillStyle = '#cdc8bd'; g.fill(); }
    for (const a of this.data.areas) if (a.t === 'railway=platform') { path(a.pts, true); g.fillStyle = '#e6e1d6'; g.fill(); }
    for (const r of this.data.rails || []) { path(r.pts, false); g.strokeStyle = '#7d7a74'; g.lineWidth = (r.sv ? 1.6 : 2.6) * S; g.stroke(); }
    g.setLineDash([7 * S, 7 * S]);
    for (const r of this.data.rails || []) { if (r.sv) continue; path(r.pts, false); g.strokeStyle = '#f4f1ea'; g.lineWidth = 1.2 * S; g.stroke(); }
    g.setLineDash([]);
    for (const b of this.data.buildings) { path(b.pts, true); g.fillStyle = b.campus ? '#5b7fb4' : '#b3aca0'; g.fill(); }
    path(this.data.campus, true); g.strokeStyle = 'rgba(29,58,107,.6)'; g.lineWidth = 3; g.setLineDash([10, 6]); g.stroke(); g.setLineDash([]);
    this.mapBase = c;
    this.mapScale = S;
  }

  drawMinimap() {
    const cv = $('minimap'), g = cv.getContext('2d');
    const W = cv.width, R = W / 2, t = this.world.terrain, S = this.mapScale;
    const p = this.player.pos, range = 130; // 반지름 m
    const k = R / range;
    g.save();
    g.clearRect(0, 0, W, W);
    g.beginPath(); g.arc(R, R, R, 0, Math.PI * 2); g.clip();
    g.fillStyle = '#d9d4c7'; g.fillRect(0, 0, W, W);
    g.drawImage(this.mapBase, (p.x - range - t.x0) * S, (p.z - range - t.z0) * S, range * 2 * S, range * 2 * S, 0, 0, W, W);
    const toMini = (x, z) => [R + (x - p.x) * k, R + (z - p.z) * k];
    // 인물 표시
    const q = MAIN_QUESTS[this.s.quest], qt = q?.target === 'story' ? this.story.step?.target : q?.target;
    for (const pp of this.people.list) {
      if (pp.x > 1e8) continue; // 숨어 있는 이야기 인물
      const [mx, my] = toMini(pp.x, pp.z);
      g.fillStyle = qt === `npc:${pp.id}` ? '#ff9f1c' : '#f6c453';
      g.beginPath(); g.arc(mx, my, 3.5, 0, Math.PI * 2); g.fill();
    }
    // 오늘 행사 자리
    g.font = '15px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const m of this.fun.miniMarks()) {
      const [mx, my] = toMini(m.x, m.z);
      if (Math.hypot(mx - R, my - R) > R - 8) continue;
      g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(mx, my, 10, 0, Math.PI * 2); g.fill();
      g.fillText(m.icon, mx, my + 1);
    }
    g.textBaseline = 'alphabetic';
    // 길: 주 퀘스트 노랑, 서브·지도 길 안내 파랑 (파랑이 위)
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [rt, col] of [[this.questRoute, MAP_MAIN], [this.waypoint && this.route, MAP_SUB]]) {
      if (!rt) continue;
      for (const [w, c] of [[6, '#ffffff'], [3.5, col]]) {
        g.strokeStyle = c; g.lineWidth = w; g.beginPath();
        rt.pts.forEach(([x, z], i) => { const [mx, my] = toMini(x, z); if (i) g.lineTo(mx, my); else g.moveTo(mx, my); });
        g.stroke();
      }
    }
    // 목표 점: 가장자리 밖이면 가장자리에
    for (const [t, col] of [[this.targetPos(), MAP_MAIN], [this.waypoint, MAP_SUB]]) {
      if (!t) continue;
      let [mx, my] = toMini(t[0], t[1]);
      const dx = mx - R, dy = my - R, L = Math.hypot(dx, dy);
      if (L > R - 10) { mx = R + dx / L * (R - 10); my = R + dy / L * (R - 10); }
      g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 2;
      g.beginPath(); g.arc(mx, my, 6, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    // 시야
    const yaw = this.cam.yaw;
    g.fillStyle = 'rgba(63,167,255,.18)';
    g.beginPath(); g.moveTo(R, R);
    g.arc(R, R, 40, Math.atan2(-Math.cos(yaw), -Math.sin(yaw)) - 0.5, Math.atan2(-Math.cos(yaw), -Math.sin(yaw)) + 0.5);
    g.closePath(); g.fill();
    // 나
    g.translate(R, R); g.rotate(-this.player.heading + Math.PI);
    g.fillStyle = '#1d3a6b'; g.strokeStyle = '#fff'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, -8); g.lineTo(6, 6); g.lineTo(0, 3); g.lineTo(-6, 6); g.closePath(); g.fill(); g.stroke();
    g.restore();
    g.fillStyle = 'rgba(0,0,0,.55)'; g.font = 'bold 11px sans-serif'; g.textAlign = 'center'; g.fillText('N', R, 13);
  }

  openMap() {
    this.mapOpen = true; $('mapview').classList.remove('hidden');
    this.mapFitView(this.route ? 'route' : 'campus');
    $('map-clear').classList.toggle('hidden', !this.waypoint);
  }
  closeMap() { this.mapOpen = false; $('mapview').classList.add('hidden'); $('map-results').classList.add('hidden'); $('map-search').blur(); }
  // 지도 검색: 이름에 글자가 들어간 건물, 장소 (최대 8개)
  searchDest(q) {
    const box = $('map-results');
    q = q.trim().replace(/\s+/g, '');
    if (!q) { box.classList.add('hidden'); return []; }
    const p = this.player.pos;
    const pool = this.searchPool = [...this.fun.mapDests(), ...this.dests]; // 오늘 행사, 이루매 소문도 찾는다 ("행사", "이루매")
    const hits = pool.filter((d) => d.name.replace(/\s+/g, '').includes(q))
      .sort((a, b) => (a.name.startsWith(q) ? 0 : 1) - (b.name.startsWith(q) ? 0 : 1) || Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, 8);
    box.innerHTML = hits.length ? hits.map((d, i) => `<button data-i="${pool.indexOf(d)}">${d.icon} ${esc(d.name)} <small class="muted">${fmtDist(Math.hypot(d.x - p.x, d.z - p.z))}</small></button>`).join('')
      : '<div class="muted small">찾는 곳이 없어요</div>';
    box.classList.remove('hidden');
    return hits;
  }
  pickDest(d) {
    this.setDest(d);
    $('map-search').value = ''; $('map-search').blur(); $('map-results').classList.add('hidden'); $('map-clear').classList.remove('hidden');
    this.drawBigMap();
  }
  drawBigMap() {
    const cv = $('bigmap'), r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, 2);
    cv.width = r.width * dpr; cv.height = r.height * dpr;
    const g = cv.getContext('2d'), t = this.world.terrain;
    // 보는 자리: mapCam (가운데 cx, cz 와 전체 보기 대비 배율 zoom)
    if (!this.mapCam) this.mapFitView('campus', false);
    const k0 = this.mapK0(cv.width, cv.height), cam = this.mapCam;
    const k = k0 * cam.zoom, ox = cv.width / 2 - cam.cx * k, oz = cv.height / 2 - cam.cz * k, vx0 = 0, vz0 = 0;
    this.bigView = { k, ox, oz, vx0, vz0, dpr };
    const toS = (x, z) => [ox + (x - vx0) * k, oz + (z - vz0) * k];
    g.fillStyle = '#d9d4c7'; g.fillRect(0, 0, cv.width, cv.height);
    const S = this.mapScale;
    const [sx0, sz0] = toS(t.x0, t.z0);
    g.drawImage(this.mapBase, sx0, sz0, (this.mapBase.width / S) * k, (this.mapBase.height / S) * k);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const fs = Math.max(11, 12 * dpr);
    // 이름표 자리 잡기: 오늘 행사 표시, 장소 아이콘을 먼저 두고, 장소 이름은 도장 장소부터 (앞서 놓인 이름·아이콘과 겹치면 이름은 빼고 아이콘만,
    // 가까이 보면 다시 보인다). 그다음 가까이 볼 때의 캠퍼스 건물 이름도 겹치면 뺀다
    const placed = [];
    const hits = (x, y, w, h) => placed.some((q) => Math.abs(q[0] - x) < (q[2] + w) / 2 && Math.abs(q[1] - y) < (q[3] + h) / 2);
    const free = (x, y, w, h) => { if (hits(x, y, w, h)) return false; placed.push([x, y, w, h]); return true; };
    const ev = this.fun.eventDest();
    const evLab = ev && ev.label + (ev.open ? ' · 지금' : '');
    if (ev) {
      const [x, y] = toS(ev.x, ev.z);
      g.font = `600 ${fs}px sans-serif`;
      placed.push([x, y, fs * 2.4, fs * 2.4], [x, y + fs * 1.9, g.measureText(evLab).width + 6 * dpr, fs * 1.2]);
    }
    const ir = this.fun.irumaeDest(), irR = ir && Math.max(45 * k, 16 * dpr), irS = ir && toS(ir.at[0], ir.at[1]);
    if (ir) placed.push([irS[0] + irR * 0.71, irS[1] - irR * 0.71, fs * 1.5, fs * 1.5]); // 이루매 소문 원 위 매 아이콘
    const placeLabel = (P) => P.name + (P.stamp ? (this.s.stamps[P.id] ? ' ✓' : ' ○') : '');
    for (const P of this.places) { const [x, y] = toS(P.anchor[0], P.anchor[1]); placed.push([x, y - fs * 0.6, fs * 1.4, fs * 1.4]); }
    const labelShown = new Set();
    g.font = `600 ${fs}px sans-serif`;
    for (const P of [...this.places].sort((a, b) => (b.stamp ? 1 : 0) - (a.stamp ? 1 : 0))) {
      const [x, y] = toS(P.anchor[0], P.anchor[1]);
      if (free(x, y + fs * 0.75, g.measureText(placeLabel(P)).width + 4 * dpr, fs * 1.15)) labelShown.add(P);
    }
    if (k / dpr > 0.9) {
      g.font = `500 ${fs * 0.85}px sans-serif`;
      const shown = new Set(this.places.flatMap((P) => [P.name, ...[].concat(P.b || [])]));
      for (const d of this.dests) {
        if (d.kind !== 'bld' || shown.has(d.name)) continue;
        const [x, y] = toS(d.x, d.z);
        if (x < -50 || y < -20 || x > cv.width + 50 || y > cv.height + 20) continue;
        const w = g.measureText(d.name).width + 6 * dpr;
        if (!free(x, y, w, fs * 1.1)) continue;
        g.lineWidth = 3 * dpr; g.strokeStyle = 'rgba(255,255,255,.85)'; g.strokeText(d.name, x, y);
        g.fillStyle = '#20345c'; g.fillText(d.name, x, y);
      }
    }
    for (const P of this.places) {
      const [x, y] = toS(P.anchor[0], P.anchor[1]);
      const stamped = this.s.stamps[P.id];
      g.font = `${fs * 1.3}px sans-serif`;
      g.fillText(P.icon, x, y - fs * 0.6);
      if (!labelShown.has(P)) continue;
      g.font = `600 ${fs}px sans-serif`;
      g.lineWidth = 3 * dpr; g.strokeStyle = 'rgba(255,255,255,.9)';
      const label = placeLabel(P);
      g.strokeText(label, x, y + fs * 0.75);
      g.fillStyle = P.stamp ? (stamped ? '#b8322a' : '#1d3a6b') : '#333';
      g.fillText(label, x, y + fs * 0.75);
      g.fillStyle = '#000';
    }
    g.lineCap = 'round'; g.lineJoin = 'round'; // 길은 행사 아이콘 밑으로. 주 퀘스트 노랑, 서브·지도 길 안내 파랑
    for (const [rt, col] of [[this.questRoute, MAP_MAIN], [this.waypoint && this.route, MAP_SUB]]) {
      if (!rt) continue;
      for (const [w, c] of [[7, '#ffffff'], [4, col]]) {
        g.strokeStyle = c; g.lineWidth = w * dpr; g.beginPath();
        rt.pts.forEach(([x, z], i) => { const [sx, sy] = toS(x, z); if (i) g.lineTo(sx, sy); else g.moveTo(sx, sy); });
        g.stroke();
      }
    }
    // 이루매 소문 (못 찾은 날): 장소 둘레 45m 점선 원. 오늘 행사: 흰 동그라미 아이콘과 시간 (열린 동안 진하게)
    if (ir) {
      const [x, y] = irS;
      g.save(); g.setLineDash([6 * dpr, 5 * dpr]); g.strokeStyle = 'rgba(138,90,53,.85)'; g.lineWidth = 2.5 * dpr;
      g.beginPath(); g.arc(x, y, irR, 0, Math.PI * 2); g.stroke(); g.restore();
      g.font = `${fs * 1.2}px sans-serif`; g.fillText('🦅', x + irR * 0.71, y - irR * 0.71);
    }
    if (ev) {
      const [x, y] = toS(ev.x, ev.z);
      g.globalAlpha = ev.open ? 1 : 0.65;
      g.fillStyle = '#fff'; g.strokeStyle = '#c98a1a'; g.lineWidth = 2.5 * dpr;
      g.beginPath(); g.arc(x, y, fs * 1.15, 0, Math.PI * 2); g.fill(); g.stroke();
      g.font = `${fs * 1.3}px sans-serif`; g.fillStyle = '#000'; g.fillText(ev.icon, x, y + fs * 0.08);
      const lab = evLab;
      g.font = `600 ${fs}px sans-serif`; g.lineWidth = 3 * dpr; g.strokeStyle = 'rgba(255,255,255,.9)';
      g.strokeText(lab, x, y + fs * 1.9); g.fillStyle = '#a5640c'; g.fillText(lab, x, y + fs * 1.9);
      g.globalAlpha = 1; g.fillStyle = '#000';
    }
    for (const [tg, col, r0] of [[this.targetPos(), MAP_MAIN, 14], [this.waypoint, MAP_SUB, 19]]) {
      if (!tg) continue; // 목표 고리 (파랑은 한 둘레 크게): 행사 아이콘 자리면 아이콘을 가리지 않게 아이콘 바깥으로 두른다
      const [x, y] = toS(tg[0], tg[1]), es = ev && toS(ev.x, ev.z);
      const r = es && Math.hypot(es[0] - x, es[1] - y) < fs * 1.15 ? Math.hypot(es[0] - x, es[1] - y) + fs * 1.15 + (r0 - 10) * dpr : r0 * dpr;
      const [cx, cy] = r > r0 * dpr ? es : [x, y];
      g.strokeStyle = col; g.lineWidth = 4 * dpr;
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
    }
    const [px, py] = toS(this.player.pos.x, this.player.pos.z);
    g.save(); g.translate(px, py); g.rotate(-this.player.heading + Math.PI);
    g.fillStyle = '#e2574c'; g.strokeStyle = '#fff'; g.lineWidth = 2 * dpr;
    const u = 9 * dpr;
    g.beginPath(); g.moveTo(0, -u); g.lineTo(u * 0.75, u * 0.75); g.lineTo(0, u * 0.35); g.lineTo(-u * 0.75, u * 0.75); g.closePath(); g.fill(); g.stroke();
    g.restore();
  }
  // 전체 보기(캠퍼스 + 청량리역, 회기역)일 때 1m 당 화면 점
  mapK0(W, H) {
    const b = this.mapAll || (this.mapAll = (() => { const cb = polyBounds([...this.data.campus, ...this.places.map((P) => P.anchor)]), pad = 60; return { minx: cb.minx - pad, maxx: cb.maxx + pad, minz: cb.minz - pad, maxz: cb.maxz + pad }; })());
    return Math.min(W / (b.maxx - b.minx), H / (b.maxz - b.minz));
  }
  mapCanvasSize() { const cv = $('bigmap'), r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, 2); return [Math.max(1, r.width * dpr), Math.max(1, r.height * dpr), dpr]; }
  // 보기 맞추기: all(전체), campus(캠퍼스와 내 자리), route(경로와 내 자리), me(내 자리 가까이)
  mapFitView(what, draw = true) {
    const [W, H, dpr] = this.mapCanvasSize(), k0 = this.mapK0(W, H), p = this.player.pos;
    let pts;
    if (what === 'all') { const b = this.mapAll; pts = [[b.minx, b.minz], [b.maxx, b.maxz]]; }
    else if (what === 'route' && this.route) pts = [...this.route.pts, [p.x, p.z]];
    else if (what === 'me') pts = [[p.x - 120, p.z - 120], [p.x + 120, p.z + 120]];
    else pts = [...this.data.campus, [p.x, p.z]];
    const b = polyBounds(pts), pad = what === 'all' ? 0 : 40;
    const k = Math.min(W / (b.maxx - b.minx + pad * 2), H / (b.maxz - b.minz + pad * 2));
    this.mapCam = { cx: (b.minx + b.maxx) / 2, cz: (b.minz + b.maxz) / 2, zoom: 1 };
    this.mapCam.zoom = this.mapClampZoom(k / k0, W, H, dpr);
    this.mapClampCenter();
    if (draw) this.drawBigMap();
  }
  mapClampZoom(z, W, H, dpr) { const k0 = this.mapK0(W, H); return Math.max(1, Math.min(z, (4 * dpr) / k0)); } // 가장 가까이: 1m = 4점
  // 화면이 지형(자료가 있는 곳) 밖으로 나가지 않게. 화면이 지형보다 넓으면 지형 가운데
  mapClampCenter() {
    const t = this.world.terrain, c = this.mapCam, [W, H] = this.mapCanvasSize(), k = this.mapK0(W, H) * c.zoom;
    const hw = W / 2 / k, hh = H / 2 / k;
    c.cx = 2 * hw >= t.w ? t.x0 + t.w / 2 : Math.max(t.x0 + hw, Math.min(t.x0 + t.w - hw, c.cx));
    c.cz = 2 * hh >= t.d ? t.z0 + t.d / 2 : Math.max(t.z0 + hh, Math.min(t.z0 + t.d - hh, c.cz));
  }
  // 화면 점(sx, sy: 캔버스 점)을 붙잡고 배율을 f 배
  mapZoomBy(f, sx, sy) {
    if (!this.mapCam) return;
    const [W, H, dpr] = this.mapCanvasSize(), c = this.mapCam, k0 = this.mapK0(W, H);
    if (sx === undefined) { sx = W / 2; sy = H / 2; }
    const k = k0 * c.zoom, wx = c.cx + (sx - W / 2) / k, wz = c.cz + (sy - H / 2) / k;
    c.zoom = this.mapClampZoom(c.zoom * f, W, H, dpr);
    const k2 = k0 * c.zoom;
    c.cx = wx - (sx - W / 2) / k2; c.cz = wz - (sy - H / 2) / k2;
    this.mapClampCenter();
    this.mapRedraw();
  }
  mapRedraw() { if (this.mapRaf) return; this.mapRaf = requestAnimationFrame(() => { this.mapRaf = 0; this.drawBigMap(); }); }
  // 끌어서 옮기기, 휠과 두 손가락으로 확대. 거의 움직이지 않은 한 번 누름만 고르기(mapClick)
  bindMapGestures() {
    const cv = $('bigmap'), ptrs = new Map();
    let drag = null, pinch = null;
    const local = (e) => { const r = cv.getBoundingClientRect(), d = cv.width / r.width; return [(e.clientX - r.left) * d, (e.clientY - r.top) * d]; };
    cv.addEventListener('pointerdown', (e) => {
      cv.setPointerCapture(e.pointerId);
      ptrs.set(e.pointerId, local(e));
      if (ptrs.size === 1) drag = { p: local(e), cx: this.mapCam.cx, cz: this.mapCam.cz, moved: false };
      else if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()];
        pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, zoom: this.mapCam.zoom, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], cx: this.mapCam.cx, cz: this.mapCam.cz };
        if (drag) drag.moved = true;
      }
    });
    cv.addEventListener('pointermove', (e) => {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.set(e.pointerId, local(e));
      const [W, H, dpr] = this.mapCanvasSize(), c = this.mapCam, k0 = this.mapK0(W, H);
      if (pinch && ptrs.size >= 2) {
        const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        // 처음 두 손가락 가운데에 있던 땅이 지금 가운데에 오게
        const k1 = k0 * pinch.zoom, wx = pinch.cx + (pinch.m[0] - W / 2) / k1, wz = pinch.cz + (pinch.m[1] - H / 2) / k1;
        c.zoom = this.mapClampZoom(pinch.zoom * d / pinch.d, W, H, dpr);
        const k2 = k0 * c.zoom;
        c.cx = wx - (m[0] - W / 2) / k2; c.cz = wz - (m[1] - H / 2) / k2;
        this.mapClampCenter(); this.mapRedraw();
      } else if (drag) {
        const [x, y] = local(e), dx = x - drag.p[0], dy = y - drag.p[1];
        if (!drag.moved && Math.hypot(dx, dy) < 6 * dpr) return;
        drag.moved = true;
        const k = k0 * c.zoom;
        c.cx = drag.cx - dx / k; c.cz = drag.cz - dy / k;
        this.mapClampCenter(); this.mapRedraw();
      }
    });
    const end = (e) => {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.delete(e.pointerId);
      if (e.type === 'pointerup' && drag && !drag.moved && !pinch && ptrs.size === 0) this.mapClick(e);
      if (ptrs.size < 2) pinch = null;
      if (ptrs.size === 1) { const p = [...ptrs.values()][0]; drag = { p, cx: this.mapCam.cx, cz: this.mapCam.cz, moved: true }; }
      if (ptrs.size === 0) drag = null;
    };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      const [x, y] = local(e);
      this.mapZoomBy(Math.exp(-Math.max(-300, Math.min(300, e.deltaY * (e.deltaMode === 1 ? 30 : 1))) * 0.0018), x, y);
    }, { passive: false });
  }
  mapClick(e) {
    const cv = $('bigmap'), r = cv.getBoundingClientRect(), dpr = cv.width / r.width;
    const { k, ox, oz, vx0, vz0 } = this.bigView;
    const x = ((e.clientX - r.left) * dpr - ox) / k + vx0, z = ((e.clientY - r.top) * dpr - oz) / k + vz0;
    // 오늘 행사 표시 > 가까운 장소 표시(30m 안) > 누른 건물 > 누른 자리
    let best = null, bd = Math.min(40, Math.max(6, (22 * cv.width / r.width) / k)); // 손가락 크기쯤 (화면 22점)
    const ev = this.fun.eventDest(), dev = this.s?.name === '개발자';
    if (ev && !dev && Math.hypot(ev.x - x, ev.z - z) < bd) { this.setDest(ev); this.drawBigMap(); $('map-clear').classList.remove('hidden'); return; }
    for (const P of this.places) { const d = Math.hypot(P.anchor[0] - x, P.anchor[1] - z); if (d < bd) { bd = d; best = P; } }
    const bld = !best && this.dests.find((d) => d.kind === 'bld' && pointInPoly(x, z, d.pts));
    if (dev) { const [t, nm] = best ? [best.spot, best.name] : bld ? [bld.doors?.[0] || [bld.x, bld.z], bld.name] : [[x, z], '고른 곳']; this.devWarp(t[0], t[1], nm); return; }
    if (this.waypoint && !best && !bld && Math.hypot(this.waypoint[0] - x, this.waypoint[1] - z) < Math.min(20, bd)) this.clearDest('길 안내를 껐어요');
    else if (best) this.setDest(this.dests.find((d) => d.name === best.name) || { name: best.name, x: best.spot[0], z: best.spot[1] });
    else if (bld) this.setDest(bld);
    else if (this.world.terrain.inBounds(x, z, 10)) this.setDest({ name: '고른 곳', x, z });
    $('map-clear').classList.toggle('hidden', !this.waypoint);
    this.drawBigMap();
    this.refreshHUD();
  }
}

const wdOK = (wd) => wd < 5;
const fmtDist = (d) => (d < 1000 ? `${Math.round(d)}m` : `${(d / 1000).toFixed(1)}km`);
const walkMin = (d) => Math.max(1, Math.round(d / WALK_SPEED / 60));
// "월·수 10:30~11:45" 처럼
function daysText(c) {
  const g = {};
  for (const x of c.days) (g[`${x.s}-${x.dur}`] ||= []).push(WEEKDAYS[x.d]);
  return Object.entries(g).map(([k, ds]) => { const [s0, d0] = k.split('-').map(Number); return `${ds.join('·')} ${hm(s0)}~${hm(s0 + d0)}`; }).join(', ');
}

// 식단 코너 줄: 같은 코너, 같은 시간의 단품(라면, 양식당 메뉴)은 한 줄로 묶는다
function menuRows(cs) {
  const groups = [];
  for (const c of cs) {
    const single = c.menu.length === 1;
    const g = single && groups.find((x) => x.single && x.c === c.c && String(x.t) === String(c.t));
    if (g) g.items.push(c); else groups.push({ c: c.c, t: c.t, single, items: [c] });
  }
  return groups.map((g) => {
    const time = g.t ? `${fmtH(g.t[0])}~${fmtH(g.t[1])}` : '';
    const first = g.items[0];
    const body = g.single ? g.items.map((c) => `<b>${esc(c.menu[0])}</b> ${won(c.p)}`).join(' · ')
      : `<b>${esc(first.menu[0])}</b> <span class="muted">${esc(first.menu.slice(1).join(', '))}</span>`;
    return `<div class="menu-corner"><span class="mc-head">${esc(g.c)} <small class="muted">${time}</small>${g.single ? '' : ` <em>${won(first.p)}</em>`}</span>`
      + `<span class="mc-menu">${body}${!g.single && first.kcal ? ` <small class="muted">${first.kcal}kcal</small>` : ''}</span></div>`;
  }).join('');
}

// 옛 저장(v1: 수업 하나 = 3학점, 평점은 수업 수로 나눔)을 v2(학점 가중 평점, 시간표)로
function migrate(s) {
  if ((s.v || 1) < 2) { s.gp = (s.gp || 0) * 3; s.gc = (s.gc || 0) * 3; s.v = 2; }
  // 2026-12-10: 한 레벨 = 경험치 100 으로 통일 (xv 2). 예전 저장은 모은 경험치(예전 식으로 그 레벨까지 쓴 것 + 남은 것)로 레벨을 다시 센다
  if ((s.xv || 1) < 2) { const lv = s.lv || 1, tot = 100 * (lv - 1) + 25 * (lv - 1) * (lv - 2) + (s.xp || 0); s.lv = 1 + Math.floor(tot / 100); s.xp = tot % 100; s.xv = 2; }
  // 2026-12: 본 퀘스트 1~5(선배 인사 ~ 첫 수업)를 이야기 퀘스트 '신입생 첫 주' 하나로 바꿨다 (story.js).
  // 그걸 다 마친 저장은 이야기를 끝낸 것으로, 중간이던 저장은 이야기 처음부터 (이미 받은 학생증, 담은 수업은 건너뛴다)
  if (!s.qv) {
    if (s.quest >= 5) { s.quest -= 4; s.story = { ch: 'freshman', step: 0, learned: [], flags: {}, started: true, done: true }; }
    else s.quest = 0;
    s.qv = 2;
  }
  // 2026-12: '하늘못의 소원' 다음에 '동아리 가입하기'를 끼웠다. 그 뒤 퀘스트에 있던 저장은 한 칸 밀어 하던 퀘스트를 그대로 잇는다
  if (s.qv < 3) { if (s.quest >= 2) s.quest += 1; s.qv = 3; }
  // 2026-12: '동아리 가입하기' 다음에 이야기 2장 '선배와 밥약'을 끼웠다. 그 뒤 퀘스트에 있던 저장은 한 칸 밀고 2장은 건너뛴다
  if (s.qv < 4) { if (s.quest >= 3) s.quest += 1; s.qv = 4; }
  // 2026-12-06: 맨 앞에 이야기 '입학식'을 넣고, 놀거리인 하늘못의 소원·배봉산 정상·캠퍼스 도장 여행(q6·q7·q8)을 서브 퀘스트로 옮겼다.
  // 이미 끝낸 것은 서브 퀘스트 완료로 적고, 하던 것이 서브로 갔으면 다음 본 퀘스트로. 입학식은 건너뛴다.
  // 1장 첫 단계 '정문에서 만난 선배'를 입학식으로 옮겨서 1장 중이던 저장은 한 단계 당긴다
  if (s.qv < 5) {
    const OLD = ['story1', 'q6', 'club', 'bobyak', 'q7', 'q8', 'q9', 'q10'], SIDE = ['q6', 'q7', 'q8'];
    s.side ||= {};
    OLD.forEach((id, i) => { if (i < s.quest && SIDE.includes(id)) s.side[id] = -1; });
    let k = s.quest;
    while (k < OLD.length && SIDE.includes(OLD[k])) k++;
    const OLD5 = ['ceremony', 'story1', 'club', 'bobyak', 'q9', 'q10']; // 이때의 본 퀘스트 순서 (qv 6 이 지금 순서로 옮긴다)
    s.quest = k >= OLD.length ? OLD5.length : OLD5.indexOf(OLD[k]);
    if (s.story?.ch === 'freshman' && !s.story.done) s.story.step = Math.max(0, s.story.step - 1);
    s.qv = 5;
  }
  // 2026-12-07: 주 퀘스트를 '정보 + 시간 흐름' 열일곱 단계로 (행정 투어·장학 서류·총MT·팀플·전농체전·트로이카를 서브에서 옮기고
  //   중간고사·대동제·종강·방학·2학기를 더했다). 옛 순서에서 끝낸 단계와 서브로 끝낸 것은 건너뛰고 처음 남은 단계부터.
  //   그 뒤 단계 가운데 기록으로 이미 된 것(test·parts)은 checkQuest 가 바로 넘긴다
  if (s.qv < 6) {
    const OLD5 = ['ceremony', 'story1', 'club', 'bobyak', 'q9', 'q10'], side = s.side || {}, done = new Set(OLD5.slice(0, s.quest));
    const FROM = { admin: 'q9', money: 'q11', mt: 'mt', teampt: 'teampt', jeonnong: 'jeonnong', troika: 'troika' }; // 서브였을 때 id
    if (s.quest >= OLD5.length) s.quest = MAIN_QUESTS.length;
    else s.quest = Math.max(0, MAIN_QUESTS.findIndex((q) => !(done.has(q.id) || (FROM[q.id] && side[FROM[q.id]] != null))));
    if (Math.floor(s.t / 1440 / 112) > 0) { const D = (s.did ||= {}); D.portal ??= 0; D.meet_jong ??= 0; } // 첫 학기를 이미 마친 저장: 종강은 한 것으로
    s.qv = 6;
  }
  // 2026-12-10: 1장 '첫 수강신청'(3번째) 다음에 '학과 교수님께 인사'를 끼웠다 (사용자 "웅 그렇게 해줘"). 그 뒤 단계(첫 수업~하늘못)에 있던 1장 저장은
  //   한 칸 밀어 하던 단계를 그대로 잇는다 (인사 단계는 건너뛴다. 그 건물 F 창 단추로 따로 인사할 수 있다)
  if (s.qv < 7) { if (s.story?.ch === 'freshman' && !s.story.done && s.story.step >= 3) s.story.step += 1; s.qv = 7; }
  s.tt ||= { term: Math.floor(Math.floor(s.t / 1440) / TERM_DAYS), list: [], prev: null, hist: [] };
  return s;
}

function area(pts) { let a = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1]; return Math.abs(a / 2); }
function centroid(pts) {
  let a = 0, cx = 0, cz = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const f = pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
    a += f; cx += (pts[j][0] + pts[i][0]) * f; cz += (pts[j][1] + pts[i][1]) * f;
  }
  if (Math.abs(a) < 1e-6) return pts[0];
  return [cx / (3 * a), cz / (3 * a)];
}
