// 사진과 앨범: 게임 화면을 따로 한 번 그려 4:3 으로 자르고 폴라로이드 틀(날짜, 문구)을 씌운다.
// 찍은 사진은 브라우저 IndexedDB('uos-album')에 학번별로 쌓는다 (localStorage 는 저장 파일이 쓰고, 사진에는 좁다).
// 가방(I)의 '앨범'에서 보고, 휴대폰·PC 에 내려받을 수 있다. 이름표·HUD 는 화면 위 HTML 이라 사진에 안 찍힌다.
import { dateOfDay } from './season.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const W = 800, H = 600; // 사진 크기 (4:3)

let dbp = null;
function db() {
  return (dbp ||= new Promise((ok, no) => {
    const r = indexedDB.open('uos-album', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id', autoIncrement: true }).createIndex('sid', 'sid');
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  }));
}
async function tx(mode, fn) {
  const d = await db();
  return new Promise((ok, no) => {
    const t = d.transaction('photos', mode), req = fn(t.objectStore('photos'));
    t.oncomplete = () => ok(req?.result); t.onerror = () => no(t.error);
  });
}
export const albumList = (sid) => tx('readonly', (st) => st.index('sid').getAll(sid)).catch(() => []);
export const albumAdd = (p) => tx('readwrite', (st) => st.add(p));

// 지금 카메라로 한 장 그려 가운데를 4:3 으로 자른다 (같은 프레임 안에서 읽어야 그림이 남아 있다)
// blur: 흐릿한 사진 (번개 모임 다음 날 "어제 기억나?" 사진)
export function capture(g, blur = 0) {
  const r = g.renderer, cv = r.domElement;
  g.story.scene?.(0); // 프레임 가운데(따라가는 카메라 다음, 연출 카메라 전)에 불려도 연출 카메라 자리로 찍는다 (사진기 셔터 키)
  r.render(g.scene, g.cam.camera);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const sw = Math.min(cv.width, cv.height * W / H), sh = sw * H / W, x = c.getContext('2d');
  if (blur) x.filter = `blur(${blur}px)`;
  x.drawImage(cv, (cv.width - sw) / 2, (cv.height - sh) / 2, sw, sh, 0, 0, W, H);
  return c;
}
// 폴라로이드: 흰 틀, 아래 넓은 칸에 문구와 날짜
function polaroid(img, text, date) {
  const m = 34, foot = 150, c = document.createElement('canvas');
  c.width = W + m * 2; c.height = H + m + foot;
  const x = c.getContext('2d');
  x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, c.width, c.height);
  x.drawImage(img, m, m);
  x.fillStyle = '#2b2b30'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '600 44px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  x.fillText(text, c.width / 2, H + m + foot * 0.42);
  x.fillStyle = '#8a8a90'; x.font = '500 26px "Pretendard", "Apple SD Gothic Neo", sans-serif';
  x.fillText(date, c.width / 2, H + m + foot * 0.75);
  return c;
}

// 사진 찍기: 흰 플래시 → 폴라로이드가 화면에 떨어지듯 나타남 → 앨범에 저장. 사진(canvas)을 돌려준다
const DAYS = '월화수목금토일';
export const dateLabel = (day) => { const d = dateOfDay(day); return `${d.year}. ${d.month}. ${d.date}. (${DAYS[day % 7]})`; };
// quiet: 플래시·폴라로이드 없이 앨범에만 넣는다
export async function takePhoto(g, text, { blur = 0, quiet = false } = {}) {
  const date = dateLabel(g.day), shot = polaroid(capture(g, blur), text, date);
  if (!quiet) await g.cine.flash();
  const blob = await new Promise((ok) => shot.toBlob(ok, 'image/jpeg', 0.88));
  try { await albumAdd({ sid: g.s.sid, day: g.day, text, date, blob }); }
  catch { g.toast('사진을 앨범에 저장하지 못했어요 (브라우저 저장 공간)'); }
  if (quiet) return shot;
  await showPolaroid(shot);
  g.toast('📷 사진을 앨범에 넣었어요. 가방(Tab) → 앨범에서 볼 수 있어요', 'good');
  return shot;
}
export async function showPolaroid(c) {
  const el = Object.assign(document.createElement('div'), { id: 'ph-drop' });
  c.className = 'ph-card';
  el.appendChild(c);
  $('story').appendChild(el);
  await new Promise((r) => setTimeout(r, 3200));
  el.classList.add('out');
  await new Promise((r) => setTimeout(r, 600));
  el.remove();
}

// 앨범 창 (가방에서 연다): 작은 사진 격자, 누르면 크게 보고 내려받기. 사진 주소(blob URL)는 다음에 열 때 지난 것을 푼다
let live = [];
export async function openAlbum(g) {
  live.forEach((u) => URL.revokeObjectURL(u));
  const list = (await albumList(g.s.sid)).reverse();
  const urls = live = list.map((p) => URL.createObjectURL(p.blob));
  g.modal('📷 앨범', list.length
    ? `<p class="muted small">${list.length}장 · 누르면 크게 보고 내려받을 수 있어요</p><div class="ph-grid">${list.map((p, i) =>
      `<button class="ph-th" data-i="${i}"><img src="${urls[i]}" alt=""><small>${esc(p.text)}</small></button>`).join('')}</div>`
    : '<p class="muted">아직 찍은 사진이 없어요. 포토존이나 행사에서 사진을 찍어 보세요.</p>', [
    { label: '가방으로', keep: true, onClick: () => g.openBag() },
  ], { wide: true });
  $('m-body').onclick = (e) => {
    const b = e.target.closest('.ph-th');
    if (!b) return;
    const p = list[+b.dataset.i], u = urls[+b.dataset.i];
    g.modal(`📷 ${p.text}`, `<img class="ph-big" src="${u}" alt=""><p class="muted small">${esc(p.date)}</p>`, [
      { label: '내려받기', cls: 'primary', keep: true, onClick: () => Object.assign(document.createElement('a'), { href: u, download: `시립대-${p.date.replace(/[^0-9.]/g, '').replace(/\.+$/, '')}-${p.id}.jpg` }).click() },
      { label: '앨범으로', keep: true, onClick: () => openAlbum(g) },
    ], { wide: true });
  };
}
