/* THE SPACE BETWEEN US — 체험 흐름 (v1.0 단톡방 반전 구조) */
(function () {
  const T = window.TSBU_CONTENT;
  const { Field, cluster, ring, shape, COLORS } = window.TSBUField;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nl = (s) => esc(s).replace(/\n/g, '<br>');
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const app = $('#app');
  const field = new Field($('#stage'));
  const panel = $('#panel');
  const actions = $('#actions');
  const top = $('#top');
  const stageNote = $('#stageNote');
  const setNote = (t) => { stageNote.textContent = t || ''; };
  const ONE = T.outsider;

  const S = { screen: 'intro', answers: {}, commit: null, custom: '', fast: false, pending: null };

  /* ---------- 방문 기록(익명 페이지 경로만) ---------- */
  function track(path) {
    try { if (location.pathname !== path) history.pushState({ tsbu: 1 }, '', path); } catch (e) { /* 무시 */ }
  }
  if (location.pathname !== '/' && !location.pathname.startsWith('/slides')) {
    try { history.replaceState(null, '', '/'); } catch (e) { /* 무시 */ }
  }
  window.addEventListener('popstate', () => { if (S.screen !== 'intro') openPause(); });

  /* ---------- 진행 표시 ---------- */
  const PROG = {
    setup: [0, 0], chat1: [0, 0], reveal: [1, 1], chat2: [1, 1], mirror: [1, 1],
    chat3: [2, 2], message: [3, 3], commit: [3, 3], result: [4, -1],
  };
  const ICON = {
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M12 11v6" stroke-linecap="round"/><circle cx="12" cy="7.6" r=".6" fill="currentColor"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  };
  function renderTop() {
    if (S.screen === 'intro') {
      top.innerHTML = `<span class="wordmark">THE SPACE BETWEEN US</span>
        <button class="icon-btn" data-act="about" aria-label="이 캠페인에 대해">${ICON.info}</button>`;
      return;
    }
    const [done, now] = PROG[S.screen];
    const n = T.chapters.length;
    const segs = T.chapters.map((c, i) => `<span class="${i < done && i !== now ? 'done' : ''}${i === now ? 'now' : ''}"></span>`).join('');
    const label = now >= 0 ? `${now + 1}/${n} ${T.chapters[now]}` : `${n}/${n}`;
    const back = S.screen === 'result' ? `<button class="icon-btn back" data-act="backToCommit" aria-label="실천 약속 다시 고르기">${ICON.back}</button>` : '';
    top.innerHTML = `${back}<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${done}" aria-valuetext="${label}">${segs}</div>
      <button class="icon-btn" data-act="pause" aria-label="잠시 멈추기">${ICON.close}</button>`;
  }

  /* ---------- 원 배치 ---------- */
  const dashFor = (d) => Math.min(1, Math.max(0, (d - 0.2) * 1.8));
  const inside = (d) => cluster({ size: 5, distance: d, dash: dashFor(d), me: true, meLabel: '나', otherColor: COLORS.member });
  const withOne = (d, meLabel) => cluster({ size: 5, distance: d, dash: dashFor(d), me: true, meLabel, otherLabel: ONE });
  const together = () => ring({ size: 5, meLabel: '나' });

  function stageFor(screen) {
    switch (screen) {
      case 'intro':
        field.set(cluster({ size: 6, distance: 0.72, dash: 1 }), { duration: 1400 });
        field.describe('여러 개의 원이 모여 있고, 한 원만 조금 떨어져 있어요.');
        break;
      case 'setup':
      case 'chat1':
        if (screen === 'setup') field.set(inside(0.12), { duration: 1200 });
        field.describe('다섯 개의 원이 서로 이어져 있어요.');
        break;
      case 'reveal':
        field.set(withOne(0.94, '나'), { duration: 1700 });
        field.describe('한 원이 다른 색으로 드러났어요. 하린의 원은 무리에서 멀리 떨어져 있어요.');
        break;
      case 'chat2':
      case 'mirror':
        field.set(withOne(0.94, '당신'), { duration: 700 });
        break;
      case 'chat3':
        field.set(withOne(0.94, '나'), { duration: 700 });
        break;
      case 'message':
        field.set(together(), { duration: 1500, outer: 0.85 });
        field.describe('다섯 개의 원이 같은 원 위에서 서로 이어졌어요.');
        break;
      case 'commit':
      case 'result':
        field.set(S.commit ? shapeFor() : together(), { duration: 1300, outer: 0.85 });
        if (S.commit) { setNote(pledge().note); field.describe(pledge().note); }
        break;
    }
  }

  /* ---------- 사진 ---------- */
  const PHOTO = {
    sunrise: '<svg viewBox="0 0 190 142" aria-label="바다 위로 해가 뜨는 사진"><defs><linearGradient id="sky1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9D3F0"/><stop offset="1" stop-color="#F3DCCF"/></linearGradient></defs><rect width="190" height="142" fill="url(#sky1)"/><circle cx="95" cy="88" r="22" fill="#F2B48E"/><rect y="88" width="190" height="54" fill="#7E98CC"/><path d="M20 102h40M82 110h48M142 100h30M40 122h58M120 128h40" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/></svg>',
    table: '<svg viewBox="0 0 190 142" aria-label="횟집 상차림 사진"><rect width="190" height="142" fill="#DAD5EA"/><circle cx="64" cy="72" r="40" fill="#fff"/><circle cx="64" cy="72" r="31" fill="none" stroke="#7E98CC" stroke-width="2"/><path d="M46 66c8-10 26-10 36 0M48 80c8-6 22-6 32 0" stroke="#F2B48E" stroke-width="6" stroke-linecap="round" fill="none"/><circle cx="142" cy="46" r="22" fill="#fff"/><circle cx="142" cy="46" r="9" fill="#A9B8E0"/><circle cx="146" cy="106" r="24" fill="#fff"/><path d="M134 104h24M136 112h20" stroke="#7B5CC0" stroke-opacity=".45" stroke-width="5" stroke-linecap="round"/><path d="M104 12l26 40M112 10l24 40" stroke="#59607F" stroke-width="3" stroke-linecap="round"/></svg>',
    jump: '<svg viewBox="0 0 190 142" aria-label="바닷가에서 점프하는 사진"><rect width="190" height="142" fill="#D6DEF4"/><rect y="96" width="190" height="46" fill="#7E98CC"/><rect y="118" width="190" height="24" fill="#ECE5D8"/><circle cx="95" cy="38" r="8" fill="#263057"/><path d="M95 47v26M95 54L78 38M95 54l17-16M95 73l-11 16M95 73l11 16" stroke="#263057" stroke-width="5" stroke-linecap="round"/><ellipse cx="95" cy="126" rx="16" ry="3" fill="#263057" opacity=".15"/></svg>',
  };

  /* ---------- 일반 화면 ---------- */
  const SCREENS = {
    intro() {
      return {
        html: `<div class="intro">
          <h1 class="display">${nl(T.meta.headline)}</h1>
          <p class="lede">${nl(T.meta.question)}</p>
          <ul class="notes">
            <li>친구들의 단톡방에서 시작하는 3분 정도의 이야기예요.</li>
            <li>언제든 멈출 수 있어요. 개인적인 경험을 적거나 공개할 필요는 없어요.</li>
            <li>고른 답장과 쓴 문장은 저장하거나 보내지 않아요.</li>
          </ul></div>`,
        actions: `<button class="btn btn-primary" data-act="toSetup">이야기 시작하기</button>`,
      };
    },
    setup() {
      return {
        html: `<p class="chapter">대화방</p>
          <h2 class="title">${nl(T.setup.title)}</h2>
          <p class="body-text">${esc(T.setup.body)}</p>
          <p class="small">${esc(T.setup.hint)}</p>`,
        actions: `<button class="btn btn-primary" data-act="toChat1">대화방 들어가기</button>`,
      };
    },
    reveal() {
      return {
        html: `<h2 class="reveal-title">${nl(T.reveal.title)}</h2>
          <p class="body-text">${esc(T.reveal.body)}</p>
          <p class="small" style="display:flex;gap:16px;flex-wrap:wrap">
            <span style="display:flex;gap:8px;align-items:center"><i class="dot one"></i>${ONE}</span>
            <span style="display:flex;gap:8px;align-items:center"><i class="dot you"></i>당신</span></p>`,
        actions: `<button class="btn btn-primary" data-act="toChat2">${esc(T.reveal.cta)}</button>`,
      };
    },
    mirror() {
      const M = T.mirror;
      const pairs = M.pairs.map((p) => `<div class="pair">
          <div class="h"><i class="dot one"></i>${ONE} “${esc(p.harin)}”</div>
          <div class="y"><i class="dot you"></i>당신 “${esc(S.answers[p.me] || '')}”</div></div>`).join('');
      return {
        html: `<p class="chapter">${ONE}의 화면</p>
          <p class="stat">${nl(M.stat)}</p>
          <p class="body-text">${esc(M.body)}</p>
          <div class="pairs"><p>${esc(M.pairsLabel)}</p>${pairs}</div>
          <p class="body-text">${esc(M.impact)}</p>
          <p class="ask">${nl(M.ask)}</p>`,
        actions: `<button class="btn btn-primary" data-act="toChat3">${esc(M.cta)}</button>`,
      };
    },
    message() {
      const M = T.message;
      const lines = M.lines.map((l, i) => `<p class="line${i === 1 ? ' mid' : ''}" style="animation-delay:${i * 1.3}s">${nl(l)}</p>`).join('');
      const later = `style="opacity:0;animation:line-in 1s var(--ease) ${M.lines.length * 1.3 + 0.2}s forwards"`;
      const elsewhere = M.elsewhere.map((e) => `<div><b>${esc(e.where)}</b><span>${esc(e.scene)}</span></div>`).join('');
      return {
        html: `<div class="message">${lines}</div>
          <div ${later}>
            <p class="small" style="margin:0">${esc(M.comfort)}</p>
            <div class="elsewhere"><p>${esc(M.elsewhereLabel)}</p>${elsewhere}</div>
          </div>`,
        actions: `<button class="btn btn-primary" data-act="toCommit">내가 만들어줄 자리</button>`,
      };
    },
    commit() {
      const opts = T.commitments.map((c) => `<button class="choice" role="radio" data-act="commit" data-v="${c.id}" aria-checked="${S.commit === c.id}">${esc(c.text)}<span class="cap">${c.capacityKo} (${c.capacity})</span></button>`).join('');
      const custom = S.commit === 'custom'
        ? `<div class="custom"><label class="sr-only" for="custom">나의 약속 직접 쓰기</label>
            <textarea id="custom" maxlength="40" placeholder="예: 단톡방에서 조용한 사람에게 먼저 말 걸기">${esc(S.custom)}</textarea>
            <div class="count"><span id="count">${S.custom.length}</span>/40, 이 문장은 이 기기 밖으로 나가지 않아요.</div></div>`
        : '';
      return {
        html: `<p class="chapter">내가 만들어줄 자리</p>
          <h2 class="title">나는 우리 사이의 거리를\n이렇게 좁혀 볼게요.</h2>
          <p class="small">일상에서 해 볼 행동 하나를 골라 주세요.</p>
          <div class="choices" role="radiogroup" aria-label="실천 약속 고르기">${opts}
            <button class="choice" role="radio" data-act="commit" data-v="custom" aria-checked="${S.commit === 'custom'}">직접 쓰기</button></div>
          ${custom}`,
        actions: `<button class="btn btn-primary" data-act="toResult" ${commitValid() ? '' : 'disabled'}>이 약속으로 할게요</button>`,
      };
    },
    result() {
      const p = pledge();
      const authorLines = T.author.lines.map((l) => `<p>${esc(l)}</p>`).join('');
      return {
        html: `<h2 class="display" style="font-size:30px">당신이 만들어줄 자리.</h2>
          <div class="pledge">
            <p class="lead">나의 실천 약속</p>
            <p class="text">${esc(p.text)}</p>
            <p class="sub">이 작은 행동으로 우리 사이의 거리를 좁혀 보겠습니다.</p>
            <p class="cap">이 약속이 키우는 힘: ${esc(p.cap)}</p>
          </div>
          <div style="display:grid;gap:10px">
            <button class="btn btn-primary" data-act="card">실천 카드 만들기</button>
            <div class="btn-row">
              <button class="btn btn-ghost" data-act="copy">약속 복사하기</button>
              <button class="btn btn-ghost" data-act="shareLink">캠페인 공유하기</button>
            </div>
            <button class="btn btn-ghost" data-act="hello">떠오르는 사람에게 안부 보내기</button>
          </div>
          <p class="closing">${esc(T.closing)}</p>
          <section class="author"><h3>${esc(T.author.title)}</h3>${authorLines}<p class="by">${esc(T.meta.author)}</p></section>
          <div class="foot">
            <button class="link-btn" data-act="backToCommit">약속 다시 고르기</button>
            <button class="link-btn" data-act="about">이 캠페인에 대해</button>
            <button class="link-btn" data-act="restart">처음부터 다시</button>
          </div>`,
        actions: '',
      };
    },
  };

  function commitValid() {
    if (!S.commit) return false;
    if (S.commit === 'custom') return S.custom.trim().length > 1;
    return true;
  }
  function pledge() {
    if (S.commit === 'custom') return { text: S.custom.trim(), cap: '관계적 포용 역량', capLine: '관계적 포용 역량', note: T.customShapeNote };
    const c = T.commitments.find((x) => x.id === S.commit) || T.commitments[0];
    return { text: c.text, cap: `${c.capacityKo} (${c.capacity})`, capLine: `${c.capacityKo} · ${c.capacity}`, note: c.shapeNote };
  }
  const shapeFor = () => shape(S.commit === 'custom' ? 'ring' : S.commit);

  /* ---------- 대화방 ---------- */
  let RUN = 0;
  const CHAT = { chat1: { head: '나', run: runChat1 }, chat2: { head: ONE, run: runChat2 }, chat3: { head: '다시, 그 순간', run: runChat3 } };
  const wait = (ms, id) => new Promise((res) => setTimeout(() => res(id === RUN), reduceMotion ? ms * 0.4 : S.fast ? ms * 0.3 : ms));

  function renderChat(screen) {
    const viewer = screen === 'chat2'
      ? `<span class="viewer one">${ONE}의 화면</span>`
      : screen === 'chat3' ? '<span class="viewer me">다시, 그 순간</span>' : '<span class="viewer me">나의 화면</span>';
    panel.innerHTML = `<div class="room-head"><b>${esc(T.room.name)}<span>${T.room.count}</span></b>${viewer}</div>
      <div class="chat" id="chat" aria-live="polite"></div>
      <div class="composer" id="composer"></div>`;
    actions.innerHTML = '';
    idleComposer(screen === 'chat1' ? '화면을 누르면 대화가 빨리 지나가요' : '');
  }
  const chatEl = () => $('#chat');
  const composer = () => $('#composer');
  function scrollChat() { const c = chatEl(); if (c) c.scrollTo({ top: c.scrollHeight, behavior: reduceMotion ? 'auto' : 'smooth' }); }

  function inputBar(text = '', typing = false) {
    const empty = !text && !typing;
    return `<div class="inputbar"><div class="field-in${empty ? ' empty' : ''}" id="inputText">${empty ? '메시지 입력' : esc(text)}${typing ? '<i class="caret"></i>' : ''}</div><span class="send" aria-hidden="true">${ICON.send}</span></div>`;
  }
  function idleComposer(hint) {
    const c = composer(); if (!c) return;
    c.innerHTML = `${hint ? `<p class="fast-hint" id="fastHint">${esc(hint)}</p>` : ''}${inputBar()}`;
  }
  function endComposer(text, label, act) {
    const c = composer(); if (!c) return;
    c.innerHTML = `${text ? `<p class="sys" style="margin:2px 0 10px">${nl(text)}</p>` : ''}<button class="btn btn-primary" data-act="${act}">${esc(label)}</button>`;
  }
  function askChoice(options, disabled = new Set()) {
    const c = composer();
    c.innerHTML = `<p class="replies-label">답장 고르기</p><div class="replies" role="group" aria-label="답장 고르기">${options.map((o) => `<button class="reply" data-act="reply" data-v="${esc(o)}" ${disabled.has(o) ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>${inputBar()}`;
    const first = c.querySelector('.reply:not([disabled])');
    if (first && document.activeElement && document.activeElement !== document.body) first.focus({ preventScroll: true });
    return new Promise((res) => { S.pending = res; });
  }

  function lastMsg() { const all = chatEl().querySelectorAll('.msg, .thought, .sys, .typing'); return all[all.length - 1]; }
  function appendMsg({ who, text, photo, side = 'them', focus = false }) {
    const c = chatEl(); if (!c) return null;
    const prev = lastMsg();
    const cont = prev && prev.classList.contains('msg') && prev.dataset.who === who;
    const isOne = who === ONE && S.screen !== 'chat1';
    const isYou = who === '당신';
    const el = document.createElement('div');
    el.className = `msg ${side}${cont ? ' cont' : ''}${isOne ? ' one' : ''}${isYou ? ' you' : ''}${focus ? ' focus-target' : ''}`;
    el.dataset.who = who;
    const bubble = photo ? `<div class="bubble photo">${PHOTO[photo]}</div>` : `<div class="bubble">${esc(text)}</div>`;
    if (side === 'mine') el.innerHTML = bubble;
    else el.innerHTML = `<i class="av${isOne ? ' one' : ''}${isYou ? ' you' : ''}"></i><div><span class="name">${esc(who)}</span>${bubble}</div>`;
    c.appendChild(el);
    scrollChat();
    return el;
  }
  function showTyping(who) {
    const c = chatEl(); if (!c) return () => {};
    const isOne = who === ONE && S.screen !== 'chat1';
    const el = document.createElement('div');
    el.className = 'typing';
    el.innerHTML = `<i class="av${isOne ? ' one' : ''}${who === '당신' ? ' you' : ''}" style="width:30px;height:30px;border-radius:50%;background:${isOne ? 'var(--violet)' : 'var(--blue)'};animation:none"></i><div class="bubble"><i></i><i></i><i></i></div>`;
    c.appendChild(el); scrollChat();
    return () => el.remove();
  }
  function appendThought(text) {
    const el = document.createElement('div');
    el.className = 'thought';
    el.innerHTML = `<span>${ONE}의 속마음</span><p>${nl(text)}</p>`;
    chatEl().appendChild(el); scrollChat();
  }
  function appendSys(text, strong) {
    const el = document.createElement('p');
    el.className = 'sys' + (strong ? ' strong' : '');
    el.textContent = text;
    chatEl().appendChild(el); scrollChat();
  }
  async function other(st, id) {
    const done = showTyping(st.who);
    const ms = st.photo ? 800 : 420 + Math.min(900, (st.text || '').length * 32);
    const ok = await wait(ms, id); done();
    if (!ok) return false;
    const el = appendMsg({ who: st.who, text: st.text, photo: st.photo, focus: st.focus });
    return el || true;
  }
  async function typeInput(text, id) {
    const box = $('#inputText'); if (!box) return false;
    box.classList.remove('empty');
    for (let i = 1; i <= [...text].length; i++) {
      box.innerHTML = esc([...text].slice(0, i).join('')) + '<i class="caret"></i>';
      if (!(await wait(75, id))) return false;
    }
    return true;
  }
  async function eraseInput(id) {
    const box = $('#inputText'); if (!box) return false;
    let chars = [...box.textContent];
    while (chars.length) {
      chars = chars.slice(0, -1);
      box.innerHTML = esc(chars.join('')) + '<i class="caret"></i>';
      if (!(await wait(45, id))) return false;
    }
    return true;
  }
  function resetInput() { const box = $('#inputText'); if (box) { box.classList.add('empty'); box.textContent = '메시지 입력'; } }

  async function runChat1(id) {
    for (const st of T.chat1) {
      if (id !== RUN) return;
      if (st.choice) {
        const t = await askChoice(st.options);
        if (t === null || id !== RUN) return;
        S.answers[st.choice] = t;
        idleComposer('');
        appendMsg({ who: '나', text: t, side: 'mine' });
        if (!(await wait(800, id))) return;
        continue;
      }
      if (!(await other(st, id))) return;
      if (st.drift !== undefined) field.set(inside(st.drift), { duration: 2200 });
      if (!(await wait(620, id))) return;
    }
    endComposer(T.chat1End, '계속', 'toReveal');
  }

  async function runChat2(id) {
    for (const st of T.chat2) {
      if (id !== RUN) return;
      if (st.thought) {
        appendThought(st.thought);
        if (!(await wait(1900, id))) return;
        continue;
      }
      if (st.me) {
        if (!(await other({ who: '당신', text: S.answers[st.me] }, id))) return;
        if (!(await wait(700, id))) return;
        continue;
      }
      if (st.who === ONE) {
        if (st.draft) {
          if (!(await typeInput(st.draft, id))) return;
          if (!(await wait(900, id))) return;
          if (!(await eraseInput(id))) return;
          if (!(await wait(400, id))) return;
        }
        if (st.text) {
          if (!(await typeInput(st.text, id))) return;
          if (!(await wait(350, id))) return;
          resetInput();
          appendMsg({ who: ONE, text: st.text, side: 'mine' });
        } else resetInput();
        if (!(await wait(700, id))) return;
        continue;
      }
      if (!(await other(st, id))) return;
      if (!(await wait(560, id))) return;
    }
    if (!(await wait(800, id))) return;
    endComposer('', '계속', 'toMirror');
  }

  async function runChat3(id) {
    appendSys(T.chat3Intro);
    if (!(await wait(900, id))) return;
    for (const m of T.chat3) {
      let focusEl = null;
      for (const c of m.context) {
        const el = appendMsg({ who: c.who, text: c.text, focus: c.focus });
        if (c.focus) focusEl = el;
        if (!(await wait(450, id))) return;
      }
      const disabled = new Set();
      for (;;) {
        const t = await askChoice(m.options.map((o) => o.text), disabled);
        if (t === null || id !== RUN) return;
        const opt = m.options.find((o) => o.text === t);
        if (opt.notice) {
          idleComposer('');
          if (focusEl) focusEl.classList.remove('focus');
          appendMsg({ who: '나', text: t, side: 'mine' });
          if (!(await wait(700, id))) return;
          for (const r of m.replies) {
            if (!(await other(r, id))) return;
            if (!(await wait(450, id))) return;
          }
          field.set(m.drift === 'ring' ? together() : withOne(m.drift, '나'), { duration: 1800, outer: m.drift === 'ring' ? 0.85 : 0.5 });
          break;
        }
        disabled.add(t);
        if (focusEl) focusEl.classList.add('focus');
        appendSys(T.nudge, true);
      }
      if (!(await wait(900, id))) return;
    }
    appendSys(T.chat3End, true);
    if (!(await wait(600, id))) return;
    endComposer('', '계속', 'toMessage');
  }

  /* ---------- 화면 전환 ---------- */
  let swapTimer = null;
  function go(screen, { fade = true } = {}) {
    RUN++;
    if (S.pending) { const p = S.pending; S.pending = null; p(null); }
    S.screen = screen;
    S.fast = false;
    const isChat = !!CHAT[screen];
    setNote('');
    renderTop();
    stageFor(screen);
    const apply = () => {
      app.classList.toggle('chatmode', isChat);
      app.classList.toggle('commitmode', screen === 'commit');
      panel.classList.remove('out');
      window.scrollTo(0, 0);
      if (isChat) {
        renderChat(screen);
        const id = RUN;
        CHAT[screen].run(id);
        return;
      }
      const view = SCREENS[screen]();
      panel.innerHTML = view.html;
      actions.innerHTML = view.actions;
      if (fade) {
        const h = panel.querySelector('h1, h2, .chapter, .stat');
        if (h && document.activeElement && document.activeElement !== document.body) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
      }
    };
    clearTimeout(swapTimer);
    if (fade) { panel.classList.add('out'); swapTimer = setTimeout(apply, 200); } else apply();
  }
  const refresh = () => {
    const view = SCREENS[S.screen]();
    panel.innerHTML = view.html;
    actions.innerHTML = view.actions;
  };

  /* ---------- 시트 ---------- */
  function sheet(html) {
    const scrim = document.createElement('div');
    scrim.className = 'scrim';
    scrim.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
    document.body.appendChild(scrim);
    requestAnimationFrame(() => scrim.classList.add('on'));
    const prev = document.activeElement;
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    const close = () => {
      scrim.classList.remove('on');
      setTimeout(() => scrim.remove(), 280);
      document.removeEventListener('keydown', onKey);
      if (prev && prev.focus) prev.focus({ preventScroll: true });
    };
    document.addEventListener('keydown', onKey);
    scrim.addEventListener('click', (e) => { if (e.target === scrim || e.target.closest('[data-close]')) close(); });
    const f = scrim.querySelector('h2'); if (f) { f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); }
    return { scrim, close };
  }
  function openPause() {
    const s = sheet(`<h2>여기서 멈춰도 괜찮아요.</h2>
      <p>이야기는 언제든 처음부터 다시 볼 수 있어요.</p>
      <div class="btns"><button class="btn btn-primary" data-close>이어서 보기</button>
      <button class="btn btn-ghost" data-x="restart">처음으로</button></div>`);
    s.scrim.querySelector('[data-x="restart"]').addEventListener('click', () => { s.close(); restart(); });
  }
  function openAbout() {
    sheet(`<h2>이 캠페인에 대해</h2>
      <p>THE SPACE BETWEEN US는 단톡방으로 이어진 가족, 친구, 동료처럼 가까운 관계 안에서 생기는 ‘보이지 않는 소외’를 다루는 인터랙티브 소셜 캠페인이에요.</p>
      <p>분명 그 공동체의 구성원이었는데도 바깥에 있는 것처럼 느꼈던 개인적인 경험에서 출발했어요. 그리고 혹시 나도 누군가에게 그런 순간을 만들어준 적은 없었는지 묻고 싶었어요.</p>
      <h3>왜 소외에 주목했나요</h3>
      <p>사회적 지지는 트라우마를 겪은 뒤 회복을 돕는 중요한 보호 요인으로 꼽혀요. 평소에 묻힌 말을 알아차리는 공동체가, 힘든 일이 닥쳤을 때 누구도 혼자 두지 않는 공동체가 될 수 있다고 생각했어요.</p>
      <h3>지키는 원칙</h3>
      <ul>
        <li>정답을 맞히거나 공감 능력을 진단하는 체험이 아니에요.</li>
        <li>고른 답장과 직접 쓴 문장은 저장하거나 보내지 않아요. 페이지 방문 수만 익명으로 집계해요.</li>
        <li>모든 소외 경험을 트라우마로 보지 않아요. 다만 소외가 쌓이면 마음을 표현하고 도움을 청하기 어려워질 수 있다는 점에 주목했어요.</li>
        <li>등장인물과 대화는 실제 경험에서 출발해 누구도 특정되지 않도록 각색한 가상의 이야기예요.</li>
      </ul>
      <p class="small" style="margin-top:18px">${esc(T.meta.credit)}<br>${esc(T.meta.author)}, 2026</p>
      <div class="btns"><button class="btn btn-ghost" data-close>닫기</button></div>`);
  }
  function openHello() {
    let pick = 0;
    const s = sheet(`<h2>떠오르는 사람이 있나요?</h2>
      <p class="small">요즘 조용했던 사람, 괜찮아 보여서 묻지 못했던 사람. 보낼지 말지는 당신이 정해요. 고른 문장은 저장되지 않아요.</p>
      <div class="choices" role="radiogroup" aria-label="안부 문장 고르기">${T.hello.map((h, i) => `<button class="choice" role="radio" data-i="${i}" aria-checked="${i === 0}">${esc(h)}</button>`).join('')}</div>
      <div class="btns">
        ${navigator.share ? '<button class="btn btn-primary" data-x="send">메신저로 보내기</button>' : ''}
        <button class="btn ${navigator.share ? 'btn-ghost' : 'btn-primary'}" data-x="copy">문장 복사하기</button>
        <button class="btn btn-ghost" data-close>닫기</button>
      </div>`);
    s.scrim.querySelectorAll('.choice').forEach((b) => b.addEventListener('click', () => {
      pick = +b.dataset.i;
      s.scrim.querySelectorAll('.choice').forEach((x) => x.setAttribute('aria-checked', +x.dataset.i === pick));
    }));
    const send = s.scrim.querySelector('[data-x="send"]');
    if (send) send.addEventListener('click', async () => { try { await navigator.share({ text: T.hello[pick] }); } catch (e) { /* 취소 */ } });
    s.scrim.querySelector('[data-x="copy"]').addEventListener('click', async () => {
      toast((await copy(T.hello[pick])) ? '문장을 복사했어요' : '복사하지 못했어요');
    });
  }
  async function openCard() {
    const p = pledge();
    const url = location.host || 'the-space-between-us.vercel.app';
    const s = sheet(`<h2>나의 실천 카드</h2><p class="small">만드는 중이에요…</p>`);
    let card;
    try { card = await window.TSBUShare.makeCard({ pledge: p.text, capacity: p.capLine, url, scene: shapeFor() }); }
    catch (e) {
      s.scrim.querySelector('.sheet').innerHTML = `<h2>카드를 만들지 못했어요.</h2><p>다른 브라우저에서 다시 시도하거나, 약속 복사하기를 이용해 주세요.</p><div class="btns"><button class="btn btn-ghost" data-close>닫기</button></div>`;
      return;
    }
    const file = new File([card.blob], 'the-space-between-us-pledge.png', { type: 'image/png' });
    const canShare = navigator.canShare && navigator.canShare({ files: [file] });
    s.scrim.querySelector('.sheet').innerHTML = `<h2>나의 실천 카드</h2>
      <img class="card-preview" src="${card.dataUrl}" alt="나의 실천 약속: ${esc(p.text)}">
      <p class="small" style="text-align:center">스토리 크기 이미지예요. 이미지를 길게 눌러 저장할 수도 있어요.</p>
      <div class="btns">
        ${canShare ? '<button class="btn btn-primary" data-x="share">이미지 공유하기</button>' : ''}
        <a class="btn ${canShare ? 'btn-ghost' : 'btn-primary'}" href="${card.dataUrl}" download="the-space-between-us-pledge.png">이미지 저장하기</a>
        <button class="btn btn-ghost" data-close>닫기</button>
      </div>`;
    const sh = s.scrim.querySelector('[data-x="share"]');
    if (sh) sh.addEventListener('click', async () => { try { await navigator.share({ files: [file], title: 'THE SPACE BETWEEN US' }); } catch (e) { /* 취소 */ } });
  }

  let toastTimer;
  function toast(msg) {
    let t = $('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 1800);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      ta.remove(); return ok;
    }
  }
  function restart() {
    Object.assign(S, { answers: {}, commit: null, custom: '' });
    go('intro');
  }

  /* ---------- 동작 ---------- */
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) {
      if (e.target.closest('#chat') && !S.fast) {
        S.fast = true;
        const h = $('#fastHint'); if (h) h.textContent = '빠르게 넘기는 중이에요';
      }
      return;
    }
    if (b.disabled) return;
    const act = b.dataset.act;
    switch (act) {
      case 'toSetup': track('/start'); go('setup'); break;
      case 'toChat1': S.answers = {}; go('chat1'); break;
      case 'reply': if (S.pending) { const p = S.pending; S.pending = null; p(b.dataset.v); } break;
      case 'toReveal': track('/reveal'); go('reveal'); break;
      case 'toChat2': go('chat2'); break;
      case 'toMirror': go('mirror'); break;
      case 'toChat3': go('chat3'); break;
      case 'toMessage': go('message'); break;
      case 'toCommit': go('commit'); break;
      case 'commit':
        S.commit = b.dataset.v;
        refresh();
        field.set(shapeFor(), { duration: 1100, outer: 0.85 });
        setNote(pledge().note);
        field.describe(pledge().note);
        if (S.commit === 'custom') { const ta = $('#custom'); if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } }
        break;
      case 'toResult': track('/complete'); go('result'); break;
      case 'backToCommit': go('commit'); break;
      case 'card': openCard(); break;
      case 'copy': {
        const p = pledge();
        const ok = await copy(`나의 실천 약속: ${p.text}\n이 작은 행동으로 우리 사이의 거리를 좁혀 보겠습니다.\nTHE SPACE BETWEEN US ${location.origin}`);
        toast(ok ? '약속을 복사했어요' : '복사하지 못했어요. 길게 눌러 직접 복사해 주세요');
        break;
      }
      case 'shareLink': {
        const data = { title: 'THE SPACE BETWEEN US', text: '함께 있지만, 혼자였던 순간. 친구들의 단톡방에서 시작하는 3분 이야기', url: location.origin + '/' };
        if (navigator.share) { try { await navigator.share(data); } catch (err) { /* 취소 */ } }
        else toast((await copy(data.url)) ? '링크를 복사했어요' : '링크를 복사하지 못했어요');
        break;
      }
      case 'hello': openHello(); break;
      case 'restart': restart(); break;
      case 'pause': openPause(); break;
      case 'about': openAbout(); break;
    }
  });
  document.addEventListener('input', (e) => {
    if (e.target.id !== 'custom') return;
    S.custom = e.target.value;
    const c = $('#count'); if (c) c.textContent = S.custom.length;
    const btn = actions.querySelector('[data-act="toResult"]'); if (btn) btn.disabled = !commitValid();
  });

  go('intro', { fade: false });
})();
