// 방문 수 세기 (송윤 2026-12-23 "방문 수 장치도 넣어줘": 학교에 건의할 때 몇 명이 해 봤는지 보여 주려고).
// 피드백과 같은 구글 앱스 스크립트 웹 앱(tools/feedback_apps_script.gs)에 type:'visit' 로 보내면 시트의 '방문' 장에 한 줄씩 쌓인다.
// 이름·위치 같은 개인 정보는 보내지 않는다. 기기마다 무작위 번호 하나를 만들어 두고 그 번호로 '몇 명'을 센다.
// 같은 탭에서 새로고침한 것은 다시 세지 않고(sessionStorage), 내 컴퓨터에서 띄운 시험(localhost)은 세지 않는다.
// 링크 끝에 ?from=에타 처럼 붙이면 '들어온 곳'에 그 글자가 남는다 (어느 홍보 글로 들어왔는지 보려고).
import { FEEDBACK_URL } from './feedback.js';

export function countVisit(isMobile) {
  try {
    if (!FEEDBACK_URL || /^(localhost|127\.|0\.0\.0\.0)/.test(location.hostname)) return;
    if (sessionStorage.getItem('uos.visited')) return;
    sessionStorage.setItem('uos.visited', '1');
    let id = localStorage.getItem('uos.vid');
    const first = !id;
    if (!id) { id = crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2); localStorage.setItem('uos.vid', id); }
    let from = new URLSearchParams(location.search).get('from') || '';
    if (!from && document.referrer) { try { from = new URL(document.referrer).hostname; } catch { /* 주소가 이상하면 비워 둔다 */ } }
    const body = JSON.stringify({ type: 'visit', id, first, device: isMobile ? '휴대폰' : '컴퓨터', from: from.slice(0, 40), site: location.hostname });
    fetch(FEEDBACK_URL, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body }).catch(() => {});
  } catch { /* 저장소를 막아 둔 브라우저 등: 세지 않고 넘어간다 */ }
}
