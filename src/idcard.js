// 학생증 받기 (아이디어 2026-12-08 "학생증 받는 것도 좀 더 구체적으로, 또한 학생증 사진도 넣어주면 좋겠어 (시립대 학생증 서칭해줘)").
// 근거: uos.ac.kr UOS_CampusLife_03_06 (2025학년도 신입생 안내): 포털에서 개인정보 제공에 동의한 학생은 우리WON뱅킹 앱으로 학생증 발급을 신청하고,
//   원하는 주소에서 우편으로 받거나 우리은행 서울시립대 지점에서 받는다. '서울시립대학교 모바일ID' 앱에 포털 ID 로 로그인하면 QR 이 생겨
//   도서관·전자식권에 쓴다. 게임에서는 대학본부 창구에서 바로 받는다.
// 학생증 그림은 실제 카드 도안을 베끼지 않고 학교 이름·학번·사진 칸만 갖춘 카드로 그린다. 사진 칸에는 내 캐릭터 얼굴 (portrait.js)
import { portrait } from './portrait.js';
import { COLLEGES, deptOf } from './content.js';

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// 학번으로 늘 같은 무늬가 나오는 QR 모양 그림 (진짜 QR 이 아니라 모양만)
function qrSvg(seed) {
  const N = 25; let h = 2166136261;
  for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rnd = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; };
  const finder = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3"/>`;
  let r = '';
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const inF = (x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9);
    if (!inF && rnd() < 0.48) r += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
  }
  return `<svg class="qr" viewBox="-1 -1 ${N + 2} ${N + 2}" shape-rendering="crispEdges"><rect x="-1" y="-1" width="${N + 2}" height="${N + 2}" fill="#fff"/><g fill="#111">${r}${finder(0, 0)}${finder(N - 7, 0)}${finder(0, N - 7)}</g></svg>`;
}

function face(g) {
  try { return g.renderer ? portrait(g.renderer, g.s.look || {}, 'me') : ''; } catch (e) { console.warn('portrait', e); return ''; }
}

// 학생증 앞면
export function cardHTML(g) {
  const s = g.s, col = COLLEGES.find((c) => c.id === s.college), img = face(g);
  return `<div class="idc"><div class="idc-top"><b>서울시립대학교</b><small>UNIVERSITY OF SEOUL</small></div>
    <div class="idc-mid">${img ? `<img src="${img}" alt="학생증 사진">` : '<div class="idc-noimg"></div>'}
      <div class="idc-info"><span class="idc-kind">학생증 · STUDENT ID</span><b>${esc(s.name)}</b><span>${esc(col?.name || '')}</span><span>${esc(deptOf(s).name)}</span><span class="idc-sid">${esc(s.sid)}</span></div>
      ${qrSvg(s.sid)}</div>
    <div class="idc-bar"></div></div>`;
}

// 대학본부 '학생증 발급받기': ① 포털 동의 ② 우리WON뱅킹 앱 신청 ③ 모바일ID 앱 QR ④ 카드 받기
export function runIdCard(g, P, done) {
  const s = g.s;
  const phone = (title, body) => `<div class="idp"><div class="idp-bar">${esc(title)}</div><div class="idp-body">${body}</div></div>`;
  const step1 = () => g.modal('🪪 학생증 발급 (1/4) 포털 동의', `<p>학생증을 만들려면 먼저 <b>학교 포털</b>에서 개인정보를 은행에 넘기는 것에 동의해요.</p>
    ${phone('서울시립대학교 포털', `<p class="idp-row">학번 <b>${esc(s.sid)}</b></p><p class="idp-row">☑️ 학생증 발급을 위한 개인정보 제3자 제공 동의 (우리은행)</p>`)}`,
  [{ label: '✅ 동의하기', cls: 'primary next', keep: true, onClick: step2 }]);
  const step2 = () => g.modal('🪪 학생증 발급 (2/4) 우리WON뱅킹 앱', `<p>휴대폰의 <b>우리WON뱅킹</b> 앱에서 학생증 발급을 신청해요. 증명사진을 올리고 받을 곳을 골라요.</p>
    ${phone('우리WON뱅킹 · 학생증 발급 신청', `<p class="idp-row">학교 <b>서울시립대학교</b></p><div class="idp-photo">${face(g) ? `<img src="${face(g)}" alt="증명사진">` : ''}<span>증명사진 등록 완료</span></div>`)}`,
  [{ label: '🏦 우리은행 서울시립대 지점에서 받기', cls: 'primary next', keep: true, onClick: () => step3('지점') },
    { label: '📮 집 주소로 우편 받기', keep: true, onClick: () => step3('우편') }]);
  const step3 = (how) => g.modal('🪪 학생증 발급 (3/4) 모바일ID 앱', `<p>카드가 오기 전에도 <b>서울시립대학교 모바일ID</b> 앱에 포털 ID 로 로그인하면 QR 학생증이 생겨요. 도서관 출입·좌석 발권과 전자식권에 써요.</p>
    ${phone('서울시립대학교 모바일ID', `<div class="idp-qr">${qrSvg(s.sid)}<span>${esc(s.name)} · ${esc(s.sid)}</span></div>`)}
    <p class="muted small">실물 카드는 ${how === '우편' ? '며칠 뒤 우편으로 와요' : '우리은행 서울시립대 지점에서 받아요'} · 게임에서는 대학본부 창구에서 바로 받아요</p>`,
  [{ label: '📱 QR 받기', cls: 'primary next', keep: true, onClick: step4 }]);
  const step4 = () => {
    done();
    g.modal('🪪 학생증 발급 (4/4) 받았어요!', `${cardHTML(g)}<p>이제 정식 시립대생이에요. 학번은 잊지 마세요! <span class="muted small">가방(Tab)에서 다시 볼 수 있어요</span></p>`,
      [{ label: '확인', cls: 'primary next' }]);
  };
  step1();
}

// 가방에서 학생증 보기
export function showIdCard(g) {
  g.modal('🪪 내 학생증', `${cardHTML(g)}<p class="muted small">모바일ID 앱 QR 로 도서관 출입·좌석 발권, 학생식당 전자식권을 써요.</p>`, [{ label: '닫기' }]);
}
