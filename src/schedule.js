// 주 퀘스트 행사 날짜 (사용자 2026-12-07: "일자가 중요한 게 아니라 순서가 중요", "퀘스트에 따라 일자가 바뀌어도 되고").
//   총MT·전농체전·대동제 마지막 밤·트로이카는 주 퀘스트 단계다 (content.js MAIN_QUESTS 의 ev).
//   - 그 단계 전에는 열지 않는다 (순서대로).
//   - 그 단계에 닿으면 내일부터 가장 가까운 그 요일·시각으로 잡고 단톡방에 알린다. 놓치면 다음 같은 요일로 다시 잡는다.
//   - 주 퀘스트로 한 뒤에는 원래 달력대로 해마다 열린다 (한 학기에 두 번 열지 않는다).
import { MAIN_QUESTS } from './content.js';
import { dateOfDay } from './season.js';
import { mtDay } from './story_mt.js';
import { jeonnongDay } from './story_sports.js';
import { troikaDay } from './story_troika.js';
import { festNight } from './story_fest.js';

const TERM = 112;
const WD = ['월', '화', '수', '목', '금', '토', '일'];
// 대동제 마지막 밤 (5월 20일): day 부터 가장 가까운 그날
const festDay = (day) => { for (let k = 0; k < 2 * TERM + 7; k++) if (festNight(day + k)) return day + k; return day; };

// wd: 요일 (0 = 월, null = 아무 날), from~to: 모이는 시각 (game.js 단추와 같다), at: 시작 시각
export const EV = {
  mt: { name: '총MT', wd: 4, from: 14, to: 16.5, at: 15, place: 'hoegi', std: mtDay,
    say: (md) => `📢 총MT 공지! ${md} 오후 3시 상봉역 경춘선 승강장 집합 → 대성리 1박 2일 🚆 회기역에서 경의중앙선 두 정거장! 회비 4만원`, again: (md) => `📢 총MT 못 온 사람들 있어서 ${md}에 한 번 더 간다! 오후 3시 상봉역 (회기역에서 출발) 🚆` },
  jeonnong: { name: '전농체전', wd: 3, from: 13.5, to: 15, at: 14, place: 'field', std: jeonnongDay,
    say: (md) => `⚽ ${md} 오후 2시 전농체전! 우리 과 축구팀 대운동장으로 모여~ 응원도 환영 📣`, again: (md) => `⚽ 전농체전 경기가 ${md} 오후 2시로 미뤄졌대! 대운동장으로 와~` },
  fest: { name: '대동제 마지막 밤', wd: null, from: 20.5, to: 22, at: 21, place: 'hall', std: festDay,
    say: (md) => `🎤 대동제 마지막 밤! ${md} 밤 9시 대강당 앞 특설무대에 비와이 온대!! 같이 가자`, again: (md) => `🎤 비와이 공연 앵콜 무대가 ${md} 밤 9시에 또 있대! 대강당 앞` },
  troika: { name: '트로이카', wd: 4, from: 18.5, to: 20.5, at: 19, place: 'hoegi', std: troikaDay,
    say: (md) => `🎉 ${md} 저녁 7시 트로이카! 경희대·외대랑 회기역 앞 거리에서 같이 논대. 과잠 입고 와~`, again: (md) => `🎉 트로이카 2부가 ${md} 저녁 7시에 있대! 회기역 앞` },
};
export const mdText = (d) => { const o = dateOfDay(d); return `${o.month}/${o.date}(${WD[d % 7]})`; };
const nextWd = (from, wd) => { if (wd == null) return from; for (let k = 0; k < 7; k++) if ((from + k) % 7 === wd) return from + k; return from; };
const stepOf = (kind) => MAIN_QUESTS.findIndex((q) => q.ev === kind);

// 행사 날 (day 에서 본 이번 또는 다음). 아직 그 주 퀘스트 단계 전이면 null
export function eventDay(g, kind, day = g.day) {
  const s = g.s, i = stepOf(kind);
  if (i >= 0 && s.quest < i) return null;
  if (i >= 0 && s.quest === i) return s.ev?.[kind] ?? null;
  const E = EV[kind];
  let d = E.std(day);
  const done = s.ev?.done?.[kind];
  if (done != null && Math.floor(d / TERM) === done) d = E.std(d + 1);
  return d;
}

// 지금 주 퀘스트가 행사면 날을 잡는다 (처음이거나 놓쳤으면). 단계가 바뀔 때와 새 날마다 부른다
export function syncEvent(g) {
  const s = g.s, k = g.mainQuest()?.ev;
  if (!k) return;
  const E = EV[k], ev = (s.ev ||= {});
  if (ev[k] != null && ev[k] >= g.day) return;
  const again = ev[k] != null;
  ev[k] = nextWd(g.day + 1, E.wd);
  if (s.chat) g.chat?.queue(s.t + 2, 'dakyung', (again ? E.again : E.say)(mdText(ev[k])), { keep: true }); // 단톡방이 생긴 뒤에만
}

// 주 퀘스트로 행사를 마쳤다: 그 학기 원래 날은 다시 열지 않는다
export function eventDone(g, kind) {
  const s = g.s;
  if (g.mainQuest()?.ev !== kind) return;
  ((s.ev ||= {}).done ||= {})[kind] = g.term;
}
