// 대학영어 말하기 (docs/구현계획.md D '대학영어 말하기', 3단계 4월): 대학영어 수업(R·S·W)에 들어가면 퀴즈 대신
//   영어 문장 세 개를 소리 내어 읽는다. 브라우저 음성 인식(Web Speech API)이 알아들은 말을 그대로 보여 주고,
//   맞은 단어가 70% 넘으면 맞힌 것으로 센다. 마이크가 없거나 막혀 있으면 빈칸 고르기로 바꾼다.
// 음성 인식은 크롬·엣지·사파리에 있고 파이어폭스엔 없다. 크롬은 소리를 구글 서버로 보내 알아듣는다 (인터넷 필요)
// 문장은 대학 새내기 생활 회화로 새로 썼다
const $ = (id) => document.getElementById(id);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const shuffle = (a) => [...a].sort(() => Math.random() - 0.5);

// [문장, 뜻, 빈칸으로 낼 단어, 틀린 보기 둘]
export const LINES = [
  ['Could you say that again, please?', '한 번만 더 말해 주시겠어요?', 'again', ['agree', 'against']],
  ['I am a freshman in the department of public administration.', '저는 행정학과 새내기예요.', 'freshman', ['fresh', 'freedom']],
  ['Where is the library on this campus?', '이 캠퍼스에서 도서관이 어디예요?', 'library', ['laboratory', 'literally']],
  ['Let me introduce myself to the class.', '반 친구들에게 제 소개를 할게요.', 'introduce', ['produce', 'reduce']],
  ['I usually take the subway to school.', '저는 보통 지하철로 학교에 와요.', 'subway', ['someway', 'sideway']],
  ['What did you do over the weekend?', '주말에 뭐 했어요?', 'weekend', ['weekday', 'week']],
  ['Our team project is due next Friday.', '우리 팀플은 다음 주 금요일까지예요.', 'due', ['do', 'dew']],
  ['I would like to join a soccer club.', '축구 동아리에 들어가고 싶어요.', 'join', ['joy', 'coin']],
  ['Can I borrow your notes from yesterday?', '어제 필기 좀 빌릴 수 있을까요?', 'borrow', ['tomorrow', 'sorrow']],
  ['The cherry blossoms on campus are beautiful.', '캠퍼스 벚꽃이 정말 예뻐요.', 'blossoms', ['bosoms', 'blouses']],
  ['I stayed up all night studying for the exam.', '시험 공부하느라 밤을 샜어요.', 'stayed', ['played', 'stated']],
  ['Excuse me, is this seat taken?', '실례지만 이 자리 주인 있어요?', 'seat', ['sit', 'set']],
  ['My favorite place is the lake near the music hall.', '제가 제일 좋아하는 곳은 음악관 옆 연못이에요.', 'favorite', ['famous', 'flavor']],
  ['I think practice makes perfect.', '연습이 완벽을 만든다고 생각해요.', 'practice', ['practical', 'pretty']],
  ['Thank you for your presentation.', '발표 잘 들었습니다.', 'presentation', ['present', 'preparation']],
];
const words = (t) => t.toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).filter(Boolean);
// 맞은 단어 비율 (순서는 안 본다. 같은 단어가 두 번이면 두 번 들려야 한다)
export function matchRate(target, heard) {
  const want = words(target), got = words(heard), left = new Map();
  for (const w of got) left.set(w, (left.get(w) || 0) + 1);
  const hit = want.map((w) => { const n = left.get(w) || 0; if (n) left.set(w, n - 1); return n > 0; });
  return { rate: hit.filter(Boolean).length / want.length, hit, want };
}
const Rec = () => window.SpeechRecognition || window.webkitSpeechRecognition;
// 한 번 듣기: 가장 잘 맞는 후보를 돌려준다. 실패하면 { error }
function listen(target, onLive) {
  return new Promise((done) => {
    const R = Rec(), r = new R();
    r.lang = 'en-US'; r.interimResults = true; r.maxAlternatives = 3; r.continuous = false;
    let best = null, over = false;
    const end = (v) => { if (over) return; over = true; clearTimeout(tm); try { r.abort(); } catch { /* 이미 멈춤 */ } done(v); };
    const tm = setTimeout(() => end(best || { error: 'timeout' }), 9000);
    r.onresult = (ev) => {
      const res = ev.results[ev.results.length - 1];
      let pick = null;
      for (let i = 0; i < res.length; i++) { const t = res[i].transcript, m = matchRate(target, t).rate; if (!pick || m > pick.rate) pick = { text: t.trim(), rate: m }; }
      if (!res.isFinal) { onLive?.(pick.text); return; }
      best = pick; end(best);
    };
    r.onerror = (ev) => end({ error: ev.error || 'error' });
    r.onend = () => end(best || { error: 'no-speech' });
    try { r.start(); } catch (e) { end({ error: 'start' }); }
  });
}

// g.modal 로 문장 세 개. 돌려주는 값 = 맞힌 문장 수
export function runSpeaking(g, { course, tag, title, note = false }) {
  const pool = shuffle(LINES).slice(0, 3);
  let mic = !!Rec() && !g.s.flags?.noMic;
  let n = 0, right = 0;
  return new Promise((finish) => {
    const meta = () => `<div class="quiz-meta"><span>${esc(course)}${tag}</span><span>${n + 1} / 3 · ${mic ? '🎤 말하기' : '✏️ 빈칸 고르기'}${note ? ' · 📝 요약 노트' : ''}</span></div>`;
    const next = () => { n++; if (n < 3) ask(); else { g.forceCloseModal(); finish(right); } };
    const ask = () => (mic ? speak : choose)();
    // 마이크로 읽기
    const speak = () => {
      const [en, ko] = pool[n];
      let busy = false, tries = 0;
      g.modal(title, `${meta()}<div class="sp-line">${esc(en)}</div><div class="sp-ko">${esc(ko)}</div><div class="sp-res" id="sp-res"><span class="muted small">🎤 를 누르고 문장을 소리 내어 읽어 보세요</span></div>`, [
        { label: '🎤 읽기', cls: 'primary next', keep: true, onClick: async (btn) => {
          if (busy) return;
          busy = true; btn.disabled = true; tries++;
          const box = $('sp-res');
          box.innerHTML = '<span class="sp-rec">● 듣는 중…</span>';
          const r = await listen(en, (t) => { box.innerHTML = `<span class="sp-rec">● </span><span class="sp-heard">${esc(t)}</span>`; });
          busy = false; btn.disabled = false;
          if (r.error) {
            // 마이크를 막았거나 음성 인식을 못 쓰는 곳: 이번 판은 고르기로
            if (['not-allowed', 'service-not-allowed', 'audio-capture', 'network', 'start'].includes(r.error)) { mic = false; g.toast('🎤 마이크를 쓸 수 없어 빈칸 고르기로 바꿔요'); return choose(); }
            box.innerHTML = `<span class="muted small">${r.error === 'no-speech' || r.error === 'timeout' ? '아무 말도 안 들렸어요. 다시 눌러 읽어 보세요' : '잘 못 들었어요. 다시 해 볼까요?'}</span>`;
            return;
          }
          const m = matchRate(en, r.text), ok = m.rate >= 0.7;
          const marked = m.want.map((w, i) => `<b class="${m.hit[i] ? 'ok' : 'no'}">${esc(w)}</b>`).join(' ');
          box.innerHTML = `<div class="sp-heard">“${esc(r.text)}”</div><div class="sp-words">${marked}</div><div class="sp-score ${ok ? 'ok' : ''}">${Math.round(m.rate * 100)}% ${ok ? '통과! 👏' : tries < 2 ? '한 번 더?' : '아쉬워요'}</div>`;
          if (ok || tries >= 2) { if (ok) right++; btn.disabled = true; setTimeout(next, ok ? 1500 : 2200); }
        } },
        { label: '마이크가 안 돼요', cls: 'nokey', keep: true, onClick: () => { mic = false; choose(); } },
      ], { noClose: true });
    };
    // 빈칸 고르기 (마이크 없을 때)
    const choose = () => {
      const [en, ko, word, wrong] = pool[n];
      const blank = esc(en).replace(new RegExp(`\\b${word}\\b`, 'i'), '<u>　　　　</u>');
      const order = shuffle([word, ...wrong].map((t, i) => ({ t, ok: i === 0 })));
      let answered = false;
      g.modal(title, `${meta()}<div class="sp-line">${blank}</div><div class="sp-ko">${esc(ko)}</div><p class="muted small" style="text-align:center">빈칸에 들어갈 말을 골라요</p>`, order.map((o, i) => ({
        label: `${i + 1}. ${o.t}`, keep: true,
        onClick: (btn) => {
          if (answered) return;
          answered = true;
          if (o.ok) right++;
          btn.classList.add(o.ok ? 'correct' : 'wrong');
          if (!o.ok) [...$('m-btns').children].forEach((b, j) => { if (order[j].ok) b.classList.add('correct'); });
          setTimeout(next, o.ok ? 600 : 1200);
        },
      })), { noClose: true });
    };
    ask();
  });
}
