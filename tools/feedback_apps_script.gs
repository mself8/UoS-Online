// UoS Online 피드백 받기: 구글 시트 → 확장 프로그램 → Apps Script 에 이 코드를 붙이고 '웹 앱'으로 배포 (실행: 나, 액세스: 모든 사용자).
// 배포 주소(…/exec)를 src/feedback.js 의 FEEDBACK_URL 에 넣는다. 게임이 보낸 피드백이 시트 첫 장에 한 줄씩 쌓인다.
// 시트 첫 줄: 시각 | 이름 | 내용 | 주 퀘스트 | 게임 날짜 | 기기
// 방문 수(2026-12-23, src/visits.js): type:'visit' 은 '방문' 장에 쌓는다. 첫 줄: 시각 | 방문자 번호 | 처음/다시 | 기기 | 들어온 곳 | 사이트
// 코드를 바꾼 뒤에는 배포 → 배포 관리 → 연필 → 버전 '새 버전' → 배포 (주소는 그대로).
function doPost(e) {
  let d = {};
  try { d = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { return out({ ok: false }); }
  if (d.type === 'visit') return visit(d);
  const text = clean(d.text, 1000);
  if (text.trim().length < 2) return out({ ok: false });
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  if (sh.getLastRow() === 0) sh.appendRow(['시각', '이름', '내용', '주 퀘스트', '게임 날짜', '기기']);
  sh.appendRow([new Date(), clean(d.name, 20), text, clean(d.quest, 60), Number(d.day) || '', clean(d.device, 10)]);
  return out({ ok: true });
}
// = + - @ 로 시작하면 시트가 수식으로 읽으니 앞에 ' 를 붙인다
function clean(v, n) { const s = String(v == null ? '' : v).slice(0, n); return /^[=+\-@]/.test(s) ? "'" + s : s; }
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function visit(d) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName('방문');
  if (!sh) {
    const lock = LockService.getScriptLock(); lock.waitLock(10000);
    sh = ss.getSheetByName('방문') || ss.insertSheet('방문', ss.getSheets().length);
    if (sh.getLastRow() === 0) sh.appendRow(['시각', '방문자 번호', '처음/다시', '기기', '들어온 곳', '사이트']);
    lock.releaseLock();
  }
  sh.appendRow([new Date(), clean(d.id, 40), d.first ? '처음' : '다시', clean(d.device, 10), clean(d.from, 40), clean(d.site, 40)]);
  return out({ ok: true });
}
