// 통학 (구현계획 F. 이동 '등교 루트'): 역에서 집에 가면 다음 날 아침 어디로 등교할지 고른다.
// 길마다 도착 시각·첫 수업까지 거리·오르막이 다르다. 거리와 오르막은 게임 지형(campus.json)에서 잰다.
// 도착 시각(집에서 나서는 시각 + 전철·버스)은 게임 값이다.
import { runLiving } from './story_room.js';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.round(m % 60)).padStart(2, '0')}`;

const ROUTES = [
  { id: 'hoegi', icon: '🚉', name: '회기역', via: '1호선·경의중앙선', at: 8 * 60 + 20, place: 'hoegi', tip: '역에서 캠퍼스까지 걸어요.' },
  { id: 'cheongnyangni', icon: '🚉', name: '청량리역', via: '1호선·경의중앙선·수인분당선·경춘선', at: 8 * 60 + 10, place: 'cheongnyangni', tip: '조금 멀어요. 역 광장 따릉이를 빌리면 빨라요.' },
  // 청량리역 4·5번 출구 앞에서 버스로 갈아타 서울시립대 앞에 내린다 (학교 SCQC '오시는 길' scqc.uos.ac.kr/introduction/map, 사용자 2026-12-09 "1 넣어줘").
  //   회기역에서 시립대로 가는 마을버스는 없다 (동대문01·02 는 경희대·외대, 동대문03 은 휘경동·장안동 쪽)
  { id: 'transfer', icon: '🚌', name: '청량리역 → 버스 환승', via: '역 4·5번 출구 앞에서 121·420·720번 등', at: 8 * 60 + 25, bike: '서울시립대 정문 앞 B', off: '정문 앞 정류장', tip: '전철에서 버스로 갈아타 정문 앞에 내려요. 걷는 길은 짧지만 갈아타는 시간이 들어요.' },
  { id: 'gate', icon: '🚌', name: '시립대입구 (버스)', via: '정문 앞 정류장', at: 8 * 60 + 35, bike: '서울시립대 정문 앞 B', tip: '내리면 바로 정문. 정문 앞 따릉이를 빌려도 돼요.' },
  // 마을버스 동대문05 (태현교통, 초록 마을버스): 답십리역 → 신답역 → 전농동 → 영광빌딩 → 시립대입구 → 청량리역환승센터 → 영휘원사거리 (OSM 노선 7484756).
  //   회기역에서 오는 마을버스가 없어 5호선 답십리역에서 탄다 (사용자 2026-12-09 "웅"). 내리는 곳 = OSM 시립대입구 정류장 (전농로, 레드포스 PC방 앞)
  { id: 'maeul05', icon: '🚐', name: '마을버스 동대문05', via: '5호선 답십리역에서 타서 시립대입구 하차', at: 8 * 60 + 30, point: [-536.2, -86.1], off: '시립대입구 정류장', tip: '초록 마을버스예요. 전농동을 지나 시립대입구에 내려요.' },
];

function startOf(g, r) {
  if (r.point) return r.point;
  if (r.place) { const P = g.placeById[r.place]; return P?.spot || P?.point; }
  const st = g.stations.find((x) => x.name === r.bike);
  return st ? [st.x + 2, st.z + 2] : null;
}

// 역에서 '집에 가기': 내일 아침 등교 길을 고른다
export async function goHome(g) {
  const s = g.s;
  if (s.home && s.flags.living == null) { runLiving(g).then(() => goHome(g)); return; } // 자취방 계약 뒤 처음 집에 가는 밤 (story_room.js)
  if (g.cine.playing) return;
  g.player.setRiding(false);
  const next = (g.minuteOfDay < 4 * 60 ? g.day : g.day + 1) * 1440; // 새벽(0~4시)에 가면 같은 날 아침
  await g.cine.overnight(() => g.advance(next + 7 * 60 - s.t)); // 자고 일어나는 화면 넘김 (밤 화면이 바로 아침 창으로 바뀌지 않게)
  const nc = g.nextClass(), today = nc && nc.off === 0 ? nc : null;
  const goal = today && g.placeOfBuilding(today.e.b);
  const G = (p) => g.world.groundAt(p[0], p[1]);
  const opts = ROUTES.map((r) => {
    const p = startOf(g, r);
    if (!p) return null;
    let info = '';
    if (goal?.spot) {
      const d = Math.hypot(goal.spot[0] - p[0], goal.spot[1] - p[1]), up = G(goal.spot) - G(p);
      const walk = d / 75; // 걷는 빠르기 어림 (분당 75m)
      const spare = today.x.s - r.at - walk;
      info = `${Math.round(d / 10) * 10}m · ${up > 3 ? `오르막 ${Math.round(up)}m` : up < -3 ? `내리막 ${Math.round(-up)}m` : '평지'} · ${spare >= 0 ? `${Math.round(spare)}분 여유` : `${Math.round(-spare)}분 늦음`}`;
    }
    return { r, p, info };
  }).filter(Boolean);
  const head = today ? `<p>📗 오늘 첫 수업: <b>${esc(today.e.name)}</b> ${hm(today.x.s)} · ${esc(today.e.b)} ${esc(today.e.room)}</p>` : '<p class="muted">오늘은 수업이 없어요. 천천히 나와도 돼요.</p>';
  const tips = opts.map(({ r }) => `${r.icon} <b>${esc(r.name)}</b> ${esc(r.via)} · ${esc(r.tip)}`).join('<br>');
  g.modal('🌅 좋은 아침! 어디로 등교할까요?', `${head}<p class="muted small">길마다 도착 시각과 언덕이 달라요.${goal ? ' 거리·오르막·여유 시간은 첫 수업 건물까지 걸어갈 때예요.' : ''}</p><p class="small">${tips}</p>`, opts.map(({ r, p, info }) => ({
    label: `${r.icon} ${r.name}`, sub: `${hm(r.at)} 도착${info ? ` · ${info}` : ''}`, cls: 'primary',
    onClick: async () => {
      await g.cine.fade(true, { ms: 450 }); // 고른 역·정류장으로 옮기는 사이를 덮는다
      g.advance(next + r.at - s.t);
      g.player.place(p[0], p[1], g.player.heading);
      g.snapCamera();
      s.flags.commute = r.id;
      // 등교 중엔 시계를 천천히 (사용자 2026-12-09 "1이 나을 듯"): 위 여유 시간은 분당 75m 로 어림하는데 게임 1분(현실 1초)엔 몇 m 밖에 못 가서
      //   여유가 있다던 길도 늦었다. 첫 수업 건물에 들어서거나 수업이 시작하면 원래대로 (game.update)
      s.commuteRun = goal ? { until: next + today.x.s, place: goal.id } : null;
      g.refreshHUD(); g.save();
      await g.cine.fade(false, { ms: 650 });
      g.toast(`${r.icon} ${r.off || r.name}에 내렸어요. ${today ? `${esc(today.e.b)}까지 가요! 가는 동안 시계가 천천히 가요` : '오늘도 힘내요!'}`, 'good');
    },
  })));
}
