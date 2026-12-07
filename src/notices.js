// 학생회관 앞 학교 공지 게시판 (docs/아이디어.md '학교 포털 연동해서 실제 지금 있는 공지사항을 게임에 넣기').
// 브라우저는 학교 누리집을 직접 읽지 못해서(다른 주소 막기), 깃허브가 매일 아침 일반공지·학사공지 목록을 받아
// notices 브랜치의 notices.json 에 둔다 (.github/workflows/notices.yml, tools/fetch_notices.py). 게임은 그 파일을 읽어
// 제목·부서·날짜를 보여 주고, 누르면 누리집 원문을 새 탭으로 연다. 게임 속 날짜가 아니라 지금 실제 공지다.
const SRC = 'https://raw.githubusercontent.com/narame7/UoS-Online/notices/notices.json';
const VIEW = (id, seq) => `https://www.uos.ac.kr/korNotice/view.do?list_id=${id}&seq=${seq}&identified=anonymous`;
const LIST = (id) => `https://www.uos.ac.kr/korNotice/list.do?list_id=${id}&identified=anonymous`;
const TITLE = '📌 학교 공지 게시판';
// 작은 링크 단추 (button.mini 와 같은 모양)
const A = 'style="display:inline-block;padding:4px 12px;border:1px solid var(--line);background:rgba(255,255,255,.08);font-size:12.5px;font-weight:700;color:inherit;text-decoration:none;white-space:nowrap" target="_blank" rel="noopener"';
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

let cache = null; // { at, data }: 30분 안에 다시 열면 다시 받지 않는다
async function load() {
  if (cache && Date.now() - cache.at < 30 * 60e3) return cache.data;
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(SRC, { signal: ctl.signal, cache: 'no-cache' });
    if (!r.ok) return null;
    const d = await r.json();
    if (!d?.boards?.length) return null;
    cache = { at: Date.now(), data: d };
    return d;
  } catch { return null; } finally { clearTimeout(t); }
}

const boardHTML = (b, n) => `<h4 style="margin:12px 0 2px">${esc(b.name)}</h4><div class="tt-list">${b.items.slice(0, n).map((it) =>
  `<div class="tt-item"><div>${it.pinned ? '<span class="tag req">공지</span> ' : ''}<b>${esc(it.title)}</b><br><small>${esc(it.dept)} · ${esc(it.date)}</small></div>`
  + `<div class="tt-side"><a ${A} href="${VIEW(b.id, it.seq)}">원문</a></div></div>`).join('')}</div>`;

export async function openNotices(g) {
  g.modal(TITLE, '<p class="muted">학교 누리집 공지를 불러오는 중…</p>', [{ label: '닫기' }]);
  const d = await load();
  if (!g.modalOpen || document.getElementById('m-title')?.textContent !== TITLE) return; // 그새 닫았다
  if (!d) {
    g.modal(TITLE, `<p>공지를 불러오지 못했어요. 인터넷 연결을 확인하거나 학교 누리집에서 직접 보세요.</p>
      <p><a ${A} href="${LIST('FA2')}">학사공지</a> <a ${A} href="${LIST('FA1')}">일반공지</a></p>`, [{ label: '닫기' }]);
    return;
  }
  const day = String(d.updated || '').slice(0, 10);
  // 학사공지(수강·성적·등록 일정)를 먼저
  const order = [...d.boards].sort((a, b) => (a.id === 'FA2' ? -1 : b.id === 'FA2' ? 1 : 0));
  g.modal(TITLE, `<p class="muted small">서울시립대 누리집 UOS공지에서 매일 아침 받아 온 실제 공지예요 (${esc(day)} 기준). 게임 속 날짜와는 달라요. '원문'을 누르면 누리집이 새 탭으로 열려요.</p>`
    + order.map((b) => boardHTML(b, 8)).join(''), [{ label: '닫기' }], { wide: true });
  g.emit?.('action', { type: 'notices' });
}
