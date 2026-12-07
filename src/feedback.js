// 피드백 남기기 (⚙️ 메뉴, 사용자 2026-12-07: "메뉴에 피드백 남기기 버튼 … 이름 + 피드백 내용을 볼 수 있게").
// 게임은 서버가 없는 정적 누리집(GitHub Pages)이라, 받는 곳은 구글 시트에 붙인 구글 앱스 스크립트 웹 앱(tools/feedback_apps_script.gs).
// 보낸 이름·내용은 그 시트에 한 줄씩 쌓이고 만든 사람만 본다 (게임 안에서 다른 사람에게 보이지 않는다).
// 웹 앱은 다른 출처의 응답을 읽게 해 주지 않으니 no-cors 로 보내고(받는 쪽에는 그대로 닿는다), 응답은 보지 않는다.
export const FEEDBACK_URL = 'https://script.google.com/macros/s/AKfycbwHn6bP4Ppw2s8l7AfHSF_AFZA5Nz8rEJJMl2HoOlFo5DRY1MWCogvMVk9KYARKyvrKQg/exec'; // 앱스 스크립트 웹 앱 주소

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GAP = 20000; // 연달아 보내기 막기 (ms)

export function openFeedback(g) {
  const name = localStorage.getItem('uos.fbName') || g.s.name || '';
  g.modal('💬 피드백 남기기', `<p class="muted small">버그, 고쳤으면 하는 곳, 아이디어 무엇이든 좋아요. 만든 사람만 봐요.</p>
    <label class="fb-l">이름<input id="fb-name" maxlength="20" autocomplete="off" value="${esc(name)}"></label>
    <label class="fb-l">내용<textarea id="fb-text" maxlength="1000" rows="6" placeholder="예) 학생회관 앞 계단에서 캐릭터가 끼어요"></textarea></label>`, [
    { label: '보내기', cls: 'primary nokey', keep: true, onClick: (el) => send(g, el) },
    { label: '닫기' },
  ]);
  setTimeout(() => document.getElementById('fb-text')?.focus(), 50);
}

async function send(g, el) {
  const nm = document.getElementById('fb-name').value.trim().slice(0, 20), text = document.getElementById('fb-text').value.trim().slice(0, 1000);
  if (text.length < 2) { g.toast('내용을 적어 주세요'); return; }
  if (!FEEDBACK_URL) { g.toast('피드백 받는 곳을 준비하고 있어요. 조금만 기다려 주세요'); return; }
  const last = +localStorage.getItem('uos.fbLast') || 0;
  if (Date.now() - last < GAP) { g.toast('조금 뒤에 다시 보내 주세요'); return; }
  el.disabled = true;
  try {
    await fetch(FEEDBACK_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ name: nm || '이름 없음', text, quest: g.mainQuest?.()?.title || '', day: g.day, device: g.input?.isTouch ? '휴대폰' : '컴퓨터' }) });
    localStorage.setItem('uos.fbLast', String(Date.now()));
    if (nm) localStorage.setItem('uos.fbName', nm);
    g.closeModal();
    g.toast('💌 보냈어요. 고마워요!', 'good');
  } catch {
    el.disabled = false;
    g.toast('못 보냈어요. 인터넷 연결을 확인해 주세요');
  }
}
