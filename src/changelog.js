// 업데이트 내역: 푸시한 커밋마다 무엇이 바뀌었는지 (data/changelog.json, tools/changelog.py 가 git 기록으로 만든다).
// 내역마다 바뀐 자리 게임 화면(data/shots/)을 제목 밑에 보여 준다 (사용자: 사람들이 바로 이해할 수 있게).
// 타이틀 화면 '📝 업데이트 내역' 버튼과 게임 안 ⚙️ 메뉴에서 연다. 마지막으로 본 뒤 새 내역 수를 버튼에 표시한다.
const SEEN_KEY = 'uos-changelog-seen';
const PAGE = 40;
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let cache = null;
async function load() {
  if (cache) return cache;
  const r = await fetch(`./data/changelog.json?t=${Math.floor(Date.now() / 600000)}`, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  cache = await r.json();
  return cache;
}

// 버튼 옆 새 내역 수 (처음 온 사람은 표시하지 않고 지금까지를 본 것으로 둔다)
export async function changelogBadge(btn) {
  try {
    const list = await load();
    if (!list.length) return;
    const seen = localStorage.getItem(SEEN_KEY);
    if (!seen) { localStorage.setItem(SEEN_KEY, list[0].d); return; }
    const n = list.filter((it) => it.d > seen).length;
    if (!n) return;
    const b = document.createElement('span');
    b.className = 'cl-badge'; b.textContent = n > 99 ? '99+' : String(n);
    btn.appendChild(b);
  } catch { /* 내역 파일이 없으면 표시하지 않는다 */ }
}

function dayLabel(d) {
  const [y, m, dd] = d.slice(0, 10).split('-').map(Number), w = WEEK[new Date(y, m - 1, dd).getDay()];
  const now = new Date(), today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const yest = new Date(now - 864e5), yday = `${yest.getFullYear()}-${String(yest.getMonth() + 1).padStart(2, '0')}-${String(yest.getDate()).padStart(2, '0')}`;
  const base = `${y === now.getFullYear() ? '' : `${y}년 `}${m}월 ${dd}일 (${w})`;
  return d.startsWith(today) ? `오늘 · ${base}` : d.startsWith(yday) ? `어제 · ${base}` : base;
}

// 본문 줄: '- ' 로 시작하면 새 항목, 들여쓴 줄은 앞 항목에 잇는다
function bullets(lines) {
  const out = [];
  for (const ln of lines) {
    if (/^\s*[-*•]\s+/.test(ln) || !out.length) out.push(ln.replace(/^\s*[-*•]\s+/, '').trim());
    else out[out.length - 1] += ' ' + ln.trim();
  }
  return out;
}

function render(list, n) {
  let html = '', day = '';
  for (const it of list.slice(0, n)) {
    const d = it.d.slice(0, 10);
    if (d !== day) { day = d; html += `<div class="cl-day">${esc(dayLabel(it.d))}</div>`; }
    html += `<div class="cl-item"><span class="cl-time">${esc(it.d.slice(11, 16))}</span><b>${esc(it.s)}</b>`;
    if (it.q) html += `<div class="cl-q">💬 반영한 의견: ${esc(it.q)}</div>`;
    for (const [f, c] of it.i || []) { // 바뀐 자리 게임 화면 (누르면 크게)
      html += `<a class="cl-shot" href="./${esc(f)}" target="_blank" rel="noopener"><img loading="lazy" decoding="async" src="./${esc(f)}" alt="${esc(c || it.s)}">${c ? `<span>${esc(c)}</span>` : ''}</a>`;
    }
    if (it.b?.length) html += `<details><summary>자세히</summary><ul>${bullets(it.b).map((t) => `<li>${esc(t)}</li>`).join('')}</ul></details>`;
    html += '</div>';
  }
  if (list.length > n) html += `<button class="btn cl-more" data-more="${n + PAGE}">이전 내역 더 보기 (${list.length - n}개)</button>`;
  return html;
}

let box = null, closeCur = null;
export async function openChangelog(onClose) {
  if (!box) {
    box = document.createElement('div');
    box.id = 'changelog'; box.className = 'overlay hidden';
    box.innerHTML = `<div class="modal-box wide"><div class="modal-head"><b>📝 업데이트 내역</b><button class="x" title="닫기">✕</button></div>
      <p class="muted small cl-intro">캠퍼스를 실제와 더 닮게 고칠 때마다 여기에 남겨요. 새로운 순서예요.</p><div class="cl-body"></div></div>`;
    document.body.appendChild(box);
    box.addEventListener('click', (e) => {
      if (e.target === box || e.target.closest('.x')) closeCur?.();
      const more = e.target.closest('[data-more]');
      if (more && cache) box.querySelector('.cl-body').innerHTML = render(cache, +more.dataset.more);
    });
  }
  let done = false;
  const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  function close() {
    if (done) return; done = true;
    box.classList.add('hidden'); window.removeEventListener('keydown', onKey, true);
    document.querySelectorAll('.cl-badge').forEach((b) => b.remove());
    onClose?.();
  }
  closeCur = close;
  window.addEventListener('keydown', onKey, true);
  const body = box.querySelector('.cl-body');
  body.innerHTML = '<p class="muted">불러오는 중…</p>';
  box.querySelector('.modal-box').scrollTop = 0;
  box.classList.remove('hidden');
  try {
    const list = await load();
    body.innerHTML = list.length ? render(list, PAGE) : '<p class="muted">아직 내역이 없어요.</p>';
    if (list.length) localStorage.setItem(SEEN_KEY, list[0].d);
  } catch {
    body.innerHTML = '<p class="muted">내역을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>';
  }
}
