/* THE SPACE BETWEEN US — 체험 흐름 (v1.2) */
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
  const KEYS = ['h1', 'h2', 'h3'];

  const S = {
    screen: 'intro', filmIdx: 0, answers: {}, dist: 0.3,
    commit: null, custom: '', fast: false, hold: false, pending: null,
    rfast: false,
  };
  // 검수 모드: 주소 끝에 ?review 를 붙이면 켜지고(?review=0 으로 끔), 이 탭에서는 계속 유지돼요.
  const REVIEW = (() => {
    try {
      const q = new URLSearchParams(location.search);
      if (q.has('review')) sessionStorage.setItem('tsbu-review', q.get('review') === '0' ? '' : '1');
      return sessionStorage.getItem('tsbu-review') === '1';
    } catch (e) { return false; }
  })();
  const answered = () => KEYS.filter((k) => S.answers[k] && S.answers[k].harin).length;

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
    film: [0, 0], chat1: [0, 0], reveal: [1, 1], chat2: [1, 1], mirror: [1, 1],
    chat3: [2, 2], message: [3, 3], commit: [3, 3], result: [4, -1],
  };
  const ICON = {
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M12 11v6" stroke-linecap="round"/><circle cx="12" cy="7.6" r=".6" fill="currentColor"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  };
  function renderTop() {
    if (S.screen === 'intro') {
      top.innerHTML = `<span class="wordmark">THE SPACE BETWEEN US</span>
        <span style="display:flex;gap:6px">${REVIEW_BTN()}</span>`;
      return;
    }
    const [done, now] = PROG[S.screen];
    const n = T.chapters.length;
    const segs = T.chapters.map((c, i) => `<span class="${i < done && i !== now ? 'done' : ''}${i === now ? 'now' : ''}"></span>`).join('');
    const label = now >= 0 ? `${now + 1}/${n} ${T.chapters[now]}` : `${n}/${n}`;
    const back = S.screen === 'result' ? `<button class="icon-btn back" data-act="backToCommit" aria-label="실천 약속 다시 고르기">${ICON.back}</button>` : '';
    top.innerHTML = `${back}<span class="wordmark wide-only">THE SPACE BETWEEN US</span><div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${done}" aria-valuetext="${label}">${segs}</div>
      ${REVIEW_BTN()}<button class="icon-btn" data-act="pause" aria-label="잠시 멈추기">${ICON.close}</button>`;
  }
  function REVIEW_BTN() { return REVIEW ? '<button class="icon-btn review" data-act="review" aria-label="섹션 바로 가기(검수용)">섹션 이동</button>' : ''; }

  /* ---------- 원 배치 ---------- */
  const dashFor = (d) => Math.min(1, Math.max(0, (d - 0.2) * 1.8));
  const inside = (d) => cluster({ size: 5, distance: d, dash: dashFor(d), me: true, meLabel: '나', otherColor: COLORS.lilac });
  const withOne = (d, meLabel) => cluster({ size: 5, distance: d, dash: dashFor(d), me: true, meLabel, otherLabel: ONE });
  const together = () => ring({ size: 5, meLabel: '나' });
  const FILM_FIELD = {
    together: () => ring({ size: 5, otherColor: COLORS.lilac, otherLabel: ONE }),
    stepout: () => cluster({ size: 5, distance: 0.66, dash: 1, otherColor: COLORS.lilac, otherLabel: ONE, linkAlpha: 0.6 }),
    four: () => cluster({ size: 5, distance: 0.92, dash: 1, otherColor: COLORS.lilac, otherAlpha: 0.35, linkAlpha: 0.25 }),
    inside: () => inside(0.3),
  };

  function stageFor(screen) {
    switch (screen) {
      case 'intro':
        field.set(cluster({ size: 6, distance: 0.72, dash: 1 }), { duration: 1400 });
        field.describe('여러 개의 원이 모여 있고, 한 원만 조금 떨어져 있어요.');
        break;
      case 'film': {
        const sc = T.film[S.filmIdx];
        field.set(FILM_FIELD[sc.field](), { duration: 1300, theta: 0 });
        field.describe(sc.caption);
        break;
      }
      case 'chat1':
        field.set(inside(S.dist), { duration: 900 });
        break;
      case 'reveal':
        field.set(withOne(S.dist, '나'), { duration: 1700 });
        field.describe('하린의 원이 다른 색으로 드러났어요.');
        break;
      case 'chat2':
      case 'mirror':
        field.set(withOne(S.dist, '당신'), { duration: 700 });
        break;
      case 'chat3':
        field.set(withOne(S.dist, '나'), { duration: 700 });
        break;
      case 'message':
        if (!S.linked) {
          const d = Math.max(S.dist, 0.66);
          field.set(cluster({ size: 5, distance: d, dash: 1, me: true, meLabel: '나', otherLabel: ONE, otherRing: 1, linkAlpha: 0.6 }), { duration: 1200, theta: 0 });
          field.enableDrag('o', {
            onDrop: ({ dist }) => {
              if (dist < 64) linkHarin();
              else {
                field.set(cluster({ size: 5, distance: d, dash: 1, me: true, meLabel: '나', otherLabel: ONE, otherRing: 1, linkAlpha: 0.6 }), { duration: 650, theta: 0 });
                const h = $('#dragHint'); if (h) h.textContent = '조금 더 가까이, 다른 원 바로 옆에 놓아 주세요.';
              }
            },
          });
          field.describe('하린의 원이 무리에서 떨어져 있어요. 끌어서 무리 가까이 놓을 수 있어요.');
        } else {
          field.set(together(), { duration: 1500, outer: 0.85, theta: 0 });
          field.describe('다섯 개의 원이 같은 원 위에서 서로 이어졌어요.');
        }
        break;
      case 'commit':
      case 'result':
        field.set(S.commit ? shapeFor() : together(), { duration: 1300, outer: 0.85 });
        if (S.commit) { setNote(pledge().note); field.describe(pledge().note); }
        break;
    }
  }

  /* ---------- 사진 ---------- */
  /* 원의 언어로 그린 장면: 사람은 원, 비어 있는 자리는 점선 원 */
  const SKY = '<defs><linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9D3F0"/><stop offset="1" stop-color="#F3DCCF"/></linearGradient></defs><rect width="190" height="142" fill="url(#skyG)"/>';
  const pc = (name) => T.people[name].color;
  const PHOTO = {
    sunrise: `<svg viewBox="0 0 190 142" preserveAspectRatio="xMidYMid slice" role="img" aria-label="바다 위로 해가 뜨는 사진">${SKY}<circle cx="95" cy="84" r="26" fill="#F2B48E"/><rect y="84" width="190" height="58" fill="#7E98CC"/><path d="M70 96h50M80 106h30M88 116h14" stroke="#F6D2BC" stroke-width="3" stroke-linecap="round" opacity=".8"/><path d="M18 104h26M140 112h30M30 126h22" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/></svg>`,
    group: `<svg viewBox="0 0 190 142" preserveAspectRatio="xMidYMid slice" role="img" aria-label="바닷가 단체 사진. 네 사람 사이에 한 자리가 비어 있다">${SKY}<circle cx="156" cy="34" r="12" fill="#F2B48E"/><rect y="64" width="190" height="36" fill="#7E98CC"/><rect y="98" width="190" height="44" fill="#ECE5D8"/>`
      + [['지우', 35], ['도윤', 65], ['민재', 95], [null, 125], ['당신', 155]].map(([n, x]) => n
        ? `<ellipse cx="${x}" cy="122" rx="11" ry="2.6" fill="#263057" opacity=".12"/><circle cx="${x}" cy="104" r="12" fill="${pc(n)}"/>`
        : `<circle cx="${x}" cy="104" r="12" fill="none" stroke="#A994D6" stroke-width="1.8" stroke-dasharray="3.2 3"/>`).join('')
      + '</svg>',
    table: `<svg viewBox="0 0 190 142" preserveAspectRatio="xMidYMid slice" role="img" aria-label="위에서 내려다본 횟집 식탁. 네 사람이 둘러앉아 있다"><rect width="190" height="142" fill="#DAD5EA"/><rect x="48" y="36" width="94" height="70" rx="14" fill="#F7F5FB"/><circle cx="76" cy="62" r="13" fill="#fff" stroke="#C5CDE8" stroke-width="2"/><circle cx="76" cy="62" r="6" fill="#F2B48E"/><circle cx="114" cy="80" r="15" fill="#fff" stroke="#C5CDE8" stroke-width="2"/><path d="M106 78h16M108 84h12" stroke="#F2B48E" stroke-width="3.5" stroke-linecap="round"/><circle cx="112" cy="52" r="6" fill="#A9B8E0"/>`
      + `<circle cx="95" cy="20" r="11" fill="${pc('지우')}"/><circle cx="95" cy="122" r="11" fill="${pc('도윤')}"/><circle cx="30" cy="71" r="11" fill="${pc('민재')}"/><circle cx="160" cy="71" r="11" fill="${pc('당신')}"/></svg>`,
    jump: `<svg viewBox="0 0 190 142" preserveAspectRatio="xMidYMid slice" role="img" aria-label="바닷가에서 높이 뛰어오른 사진">${SKY}<rect y="88" width="190" height="30" fill="#7E98CC"/><rect y="116" width="190" height="26" fill="#ECE5D8"/><circle cx="95" cy="44" r="14" fill="${pc('도윤')}"/><path d="M80 66q15 10 30 0M84 76q11 7 22 0" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".85"/><ellipse cx="95" cy="128" rx="13" ry="2.8" fill="#263057" opacity=".14"/></svg>`,
  };
  PHOTO.four = PHOTO.group;

  /* ---------- 일반 화면 ---------- */
  const filmChat = (lines) => lines.map((m, i) => {
    const p = T.people[m.who];
    return `<div class="msg them mini" style="animation-delay:${0.3 + i * 0.85}s"><i class="av" style="background:${p.color}">${p.initial}</i><div><span class="name">${esc(m.who)}</span><div class="bubble" style="background:${p.tint}">${esc(m.text)}</div></div></div>`;
  }).join('');

  const SCREENS = {
    intro() {
      return {
        html: `<div class="intro">
          <h1 class="display">${nl(T.meta.headline)}</h1>
          <p class="lede">${nl(T.meta.question)}</p>
          <ul class="notes">
            <li>친구들의 단톡방에서 시작하는 3분 정도의 이야기예요.</li>
            <li>언제든 멈출 수 있어요. 개인적인 경험을 적거나 공개할 필요는 없어요.</li>
            <li>고른 답장과 쓴 문장은 저장하지 않아요. 실천 약속은 원할 때만 익명으로 '소속감 지도'에 더해져요.</li>
          </ul></div>`,
        actions: `<button class="btn btn-primary" data-act="toFilm">이야기 시작하기</button>
          <div class="btn-row"><button class="btn btn-ghost btn-sm" data-act="about">이 캠페인에 대해</button><a class="btn btn-ghost btn-sm" href="/case">만든 과정 보기</a></div>`,
      };
    },
    film() {
      const sc = T.film[S.filmIdx];
      const last = S.filmIdx === T.film.length - 1;
      const bar = T.film.map((_, i) => `<span class="${i < S.filmIdx ? 'done' : ''}${i === S.filmIdx ? 'now' : ''}"><i style="animation-duration:${filmTime(i)}ms"></i></span>`).join('');
      let frame = '';
      if (sc.chat) frame = `<div class="film-chat">${filmChat(sc.chat)}</div>`;
      else if (sc.photo) frame = `<div class="film-photo">${PHOTO[sc.photo]}</div>`;
      else frame = `<div class="film-room"><b>${esc(T.room.name)}<span>${T.room.count}</span></b><span class="badge">새 메시지 24</span></div>`;
      return {
        html: `<div class="film">
            <div class="film-bar" aria-hidden="true">${bar}</div>
            <p class="film-when">${esc(sc.when)}</p>
            <button class="film-frame" data-act="${last ? 'noop' : 'filmNext'}" aria-label="다음 장면">${frame}</button>
            <p class="film-caption">${esc(sc.caption)}</p>
            ${sc.hint ? `<p class="small">${esc(sc.hint)}</p>` : ''}
          </div>`,
        actions: last
          ? `<button class="btn btn-primary" data-act="toChat1">대화방 들어가기</button>`
          : `<div class="btn-row"><button class="btn btn-ghost" data-act="filmSkip">건너뛰기</button><button class="btn btn-primary" data-act="filmNext">다음</button></div>`,
      };
    },
    reveal() {
      return {
        html: `<h2 class="reveal-title">${nl(T.reveal.title)}</h2>
          <p class="body-text">${esc(T.reveal.body)}</p>
          <p class="small legend">
            <span><i class="dot one"></i>${ONE}</span>
            <span><i class="dot you"></i>당신</span></p>`,
        actions: `<button class="btn btn-primary" data-act="toChat2">${esc(T.reveal.cta)}</button>`,
      };
    },
    mirror() {
      const M = T.mirror;
      const n = answered();
      const body = n === 0 ? M.body[0] : n === 3 ? M.body[3] : M.body.some;
      const pairs = M.pairs.map((p) => {
        const a = S.answers[p.key] || { text: '', harin: false };
        return `<div class="pair${a.harin ? ' reached' : ''}">
          <div class="h"><i class="dot one"></i>${ONE} “${esc(p.harin)}”</div>
          <div class="y"><i class="dot you"></i>당신 “${esc(a.text)}”${a.harin ? '<em>하린에게 닿은 말</em>' : ''}</div></div>`;
      }).join('');
      return {
        html: `<p class="chapter">${ONE}의 화면</p>
          <p class="stat">${nl(M.stat(n))}</p>
          <p class="body-text">${esc(body)}</p>
          <div class="pairs"><p>${esc(M.pairsLabel)}</p>${pairs}</div>
          ${n < 3 ? `<p class="body-text">${esc(M.impact)}</p>` : ''}
          <p class="ask">${nl(M.ask)}</p>`,
        actions: n < 3
          ? `<button class="btn btn-primary" data-act="toChat3">${esc(M.cta)}</button>`
          : `<button class="btn btn-primary" data-act="toMessage">${esc(M.ctaAll)}</button>`,
      };
    },
    message() {
      if (!S.linked) {
        return {
          html: `<p class="chapter">마지막으로</p>
            <h2 class="title">하린의 원을 끌어와\n무리와 이어 주세요.</h2>
            <p class="small" id="dragHint">그림 속 하린의 원을 끌어 다른 원들 가까이 놓아 보세요.</p>`,
          actions: `<button class="btn btn-ghost" data-act="linkNow">끌지 않고 이어 주기</button>`,
        };
      }
      const M = T.message;
      const lines = M.lines.map((l, i) => `<p class="line${i === 1 ? ' mid' : ''}" style="animation-delay:${i * 1.0}s">${nl(l)}</p>`).join('');
      const later = `style="opacity:0;animation:line-in 1s var(--ease) ${M.lines.length * 1.0 + 0.2}s forwards"`;
      const elsewhere = M.elsewhere.map((e) => `<div><b>${esc(e.where)}</b><span>${esc(e.scene)}</span></div>`).join('');
      return {
        html: `<div class="message">${lines}</div>
          <div ${later}>
            <p class="small" style="margin:0">${esc(M.comfort)}</p>
            <div class="elsewhere"><p>${esc(M.elsewhereLabel)}</p>${elsewhere}</div>
          </div>`,
        actions: `<button class="btn btn-primary" data-act="toCommit">${esc(M.cta)}</button>`,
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
        html: `<p class="chapter">내가 실천할 행동</p>
          <h2 class="title">${nl(T.commitTitle)}</h2>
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
        html: `<h2 class="display result-title">${nl(T.resultTitle)}</h2>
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
          <section class="mapbox" aria-labelledby="mapTitle">
            <h3 id="mapTitle">소속감 지도</h3>
            <p class="small">사람들이 고른 실천 약속이 그 모양 그대로 놓이고, 서로 이어지는 지도예요. 옆으로 끌면 돌려 볼 수 있고, 모양을 누르면 어떤 힘인지 보여요.</p>
            <canvas id="mapCanvas" role="img" aria-label="사람들이 고른 실천 약속이 종류별로 모여 이어진 지도"></canvas>
            <div id="mapLegend"></div>
            <button class="btn btn-primary" id="addMap" data-act="addMap">내 약속을 지도에 더하기</button>
            <p class="map-done" id="mapDone" hidden>내 약속도 지도에 있어요.<br>'나'라고 적힌 모양이 내 약속이에요.</p>
            <p class="small map-privacy">약속의 종류와 시각만 익명으로 저장돼요. 이름과 직접 쓴 문장은 저장되지 않아요.</p>
          </section>
          <p class="closing">${esc(T.closing)}</p>
          <section class="author"><h3>${esc(T.author.title)}</h3>${authorLines}<p class="by">${esc(T.meta.author)}</p></section>
          <div class="foot">
            <button class="link-btn" data-act="backToCommit">약속 다시 고르기</button>
            <button class="link-btn" data-act="about">이 캠페인에 대해</button>
            <a class="link-btn" href="/case">만든 과정 보기</a>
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
    return { text: c.text, cardText: c.cardText, cap: `${c.capacityKo} (${c.capacity})`, capLine: `${c.capacityKo} · ${c.capacity}`, note: c.shapeNote };
  }
  const shapeFor = () => shape(S.commit === 'custom' ? 'ring' : S.commit);

  /* ---------- 배경 장면(짧은 영상) ---------- */
  let filmTimer = null;
  function filmTime(i) {
    const sc = T.film[i];
    if (reduceMotion) return 9000;
    return 1300 + (sc.chat ? sc.chat.length * 850 : 700) + sc.caption.length * 30;
  }
  function startFilmTimer() {
    clearTimeout(filmTimer);
    if (S.filmIdx >= T.film.length - 1) return;
    filmTimer = setTimeout(() => { if (S.screen === 'film') nextFilm(); }, filmTime(S.filmIdx));
  }
  function nextFilm() {
    if (S.filmIdx < T.film.length - 1) { S.filmIdx++; go('film'); }
  }

  /* ---------- 대화방 ---------- */
  let RUN = 0;
  const CHAT = { chat1: runChat1, chat2: runChat2, chat3: runChat3 };
  const wait = (ms, id) => new Promise((res) => {
    let left = S.rfast ? ms * 0.12 : reduceMotion ? ms * 0.4 : S.fast ? ms * 0.3 : ms;
    const tick = () => {
      if (id !== RUN) return res(false);
      if (S.hold) return setTimeout(tick, 200);
      if (left <= 0) return res(true);
      const step = Math.min(left, 100); left -= step; setTimeout(tick, step);
    };
    tick();
  });

  function renderChat(screen) {
    const viewer = screen === 'chat2'
      ? `<span class="viewer one">${ONE}의 화면, 밤 11시</span>`
      : screen === 'chat3' ? '<span class="viewer me">다시, 그 순간</span>' : '<span class="viewer me">나의 화면</span>';
    panel.innerHTML = `<div class="room">
        <div class="room-head"><b>${esc(T.room.name)}<span>${T.room.count}</span></b>${viewer}</div>
        <div class="chat-wrap"><div class="chat" id="chat" aria-live="polite"><p class="date-div"><span>${esc(T.room.date)}</span></p></div>
          <button class="jump" id="jump" data-act="jump" hidden>${ICON.down}대화 이어 보기</button></div>
        <div class="composer" id="composer"></div>
      </div>`;
    actions.innerHTML = '';
    S.hold = false;
    clock = T.room.start; tickN = 0;
    const c = chatEl();
    c.addEventListener('scroll', () => {
      const near = c.scrollHeight - c.scrollTop - c.clientHeight < 72;
      S.hold = !near;
      $('#jump').hidden = near;
    }, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(() => { if (!S.hold) scrollChat(); }).observe(c);
    idleComposer(screen === 'chat1' ? '화면을 누르면 대화가 빨리 지나가요. 위로 올리면 지난 대화를 볼 수 있어요.' : '');
  }
  const chatEl = () => $('#chat');
  const composer = () => $('#composer');
  function scrollChat(force) {
    const c = chatEl(); if (!c) return;
    if (S.hold && !force) return;
    c.scrollTop = c.scrollHeight;
  }

  function inputBar() {
    return `<div class="inputbar"><div class="field-in empty" id="inputText">메시지 입력</div><span class="send" aria-hidden="true">${ICON.send}</span></div>`;
  }
  function idleComposer(hint) {
    const c = composer(); if (!c) return;
    c.innerHTML = `${hint ? `<p class="fast-hint" id="fastHint">${esc(hint)}</p>` : ''}${inputBar()}`;
  }
  function endComposer(text, label, act) {
    const c = composer(); if (!c) return;
    c.innerHTML = `${text ? `<p class="sys" style="margin:2px 0 10px">${nl(text)}</p>` : ''}<button class="btn btn-primary" data-act="${act}">${esc(label)}</button>`;
  }
  function askChoice(options) {
    const c = composer();
    c.innerHTML = `<p class="replies-label">답장 고르기</p><div class="replies" role="group" aria-label="답장 고르기">${options.map((o, i) => `<button class="reply" data-act="reply" data-i="${i}">${esc(o.text)}</button>`).join('')}</div>`;
    S.hold = false; scrollChat(true);
    return new Promise((res) => { S.pending = (i) => res(i === null ? null : options[+i]); });
  }
  function askWrite(m) {
    const C3 = T.chat3;
    const c = composer();
    c.innerHTML = `<p class="replies-label">${esc(C3.suggestLabel)}</p>
      <div class="replies chips">${m.suggest.map((t) => `<button class="reply" data-act="suggest" data-v="${esc(t)}" aria-pressed="false">${esc(t)}</button>`).join('')}</div>
      <form class="inputbar live" id="liveForm"><label class="sr-only" for="liveInput">하린에게 보낼 말</label>
        <input id="liveInput" type="text" maxlength="60" placeholder="${esc(C3.placeholder)}" enterkeyhint="send" autocomplete="off">
        <button class="send" type="submit" id="liveSend" aria-label="보내기" disabled>${ICON.send}</button></form>`;
    S.hold = false; scrollChat(true);
    return new Promise((res) => { S.pending = (v) => res(v); });
  }

  function lastMsg() { const all = chatEl().querySelectorAll('.msg, .thought, .sys, .typing'); return all[all.length - 1]; }
  function personOf(who) {
    const p = T.people[who] || T.people['당신'];
    const color = who === ONE && S.screen !== 'chat1' ? p.reveal : p.color;
    return { initial: p.initial, color, tint: p.tint };
  }
  let clock = T.room.start;
  let tickN = 0;
  const fmtTime = (m) => { const h = Math.floor(m / 60) % 24; const mm = String(m % 60).padStart(2, '0'); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${mm}`; };
  function startRead(el) {
    const u = el.querySelector('.unread'); if (!u) return;
    let n = T.room.count - 1;
    const step = () => {
      if (!u.isConnected) return;
      n -= 1 + (Math.random() < 0.35 ? 1 : 0);
      if (n <= 0) { u.remove(); return; }
      u.textContent = n;
      setTimeout(step, reduceMotion ? 120 : 380 + Math.random() * 650);
    };
    setTimeout(step, reduceMotion ? 120 : 600 + Math.random() * 500);
  }
  const photoBundle = (list, more) => `<div class="bubble photos">${list.map((k, i) => `<span class="ph ph${i}"${i === list.length - 1 && more ? ` data-more="+${more}"` : ''}>${PHOTO[k]}</span>`).join('')}</div>`;
  function appendMsg({ who, text, photo, photos, more, side = 'them', focus = false }) {
    const c = chatEl(); if (!c) return null;
    const prev = lastMsg();
    const cont = prev && prev.classList.contains('msg') && prev.dataset.who === who && prev.dataset.side === side;
    if (++tickN % 2 === 0) clock += 1;
    const time = fmtTime(clock);
    if (cont && prev.dataset.time === time) { const t = prev.querySelector('.meta time'); if (t) t.remove(); }
    const isYou = who === '당신';
    const el = document.createElement('div');
    el.className = `msg ${side}${cont ? ' cont' : ''}${who === ONE && S.screen !== 'chat1' ? ' one' : ''}${isYou ? ' you' : ''}${focus ? ' focus' : ''}`;
    el.dataset.who = who; el.dataset.side = side; el.dataset.time = time;
    const p = personOf(who);
    const body = photos ? photoBundle(photos, more)
      : photo ? `<div class="bubble photo">${PHOTO[photo]}</div>`
      : `<div class="bubble"${side === 'them' ? ` style="--tint:${p.tint}"` : ''}>${esc(text)}</div>`;
    const meta = `<span class="meta">${side === 'mine' ? `<b class="unread">${T.room.count - 1}</b>` : ''}<time>${time}</time></span>`;
    const row = side === 'mine' ? `<div class="row">${meta}${body}</div>` : `<div class="row">${body}${meta}</div>`;
    if (side === 'mine') el.innerHTML = row;
    else el.innerHTML = `<i class="av${isYou ? ' you' : ''}" style="background:${p.color}">${p.initial}</i><div><span class="name">${esc(who)}</span>${row}</div>`;
    c.appendChild(el);
    if (side === 'mine') startRead(el);
    scrollChat();
    return el;
  }
  function showTyping(who) {
    const c = chatEl(); if (!c) return () => {};
    const p = personOf(who);
    const el = document.createElement('div');
    el.className = 'typing';
    el.innerHTML = `<i class="av" style="background:${p.color}">${p.initial}</i><div class="bubble"><i></i><i></i><i></i></div>`;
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
    const ms = st.photo || st.photos ? 700 : 320 + Math.min(800, (st.text || '').length * 25);
    const ok = await wait(ms, id); done();
    if (!ok) return false;
    return appendMsg({ who: st.who, text: st.text, photo: st.photo, photos: st.photos, more: st.more, focus: st.focus }) || true;
  }
  async function typeInput(text, id) {
    const box = $('#inputText'); if (!box) return false;
    box.classList.remove('empty');
    const chars = [...text];
    for (let i = 1; i <= chars.length; i++) {
      box.innerHTML = esc(chars.slice(0, i).join('')) + '<i class="caret"></i>';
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
  async function harinTypes(text, id, draft) {
    if (draft) {
      if (!(await typeInput(draft, id))) return false;
      if (!(await wait(900, id))) return false;
      if (!(await eraseInput(id))) return false;
      if (!(await wait(400, id))) return false;
    }
    if (text) {
      if (!(await typeInput(text, id))) return false;
      if (!(await wait(350, id))) return false;
      resetInput();
      appendMsg({ who: ONE, text, side: 'mine' });
    } else resetInput();
    return true;
  }
  const moveDist = (delta) => { S.dist = Math.min(0.94, Math.max(0.18, S.dist + delta)); };

  async function runChat1(id) {
    for (const st of T.chat1) {
      if (id !== RUN) return;
      if (st.choice) {
        const opt = await askChoice(st.options);
        if (opt === null || id !== RUN) return;
        S.answers[st.choice] = { text: opt.text, harin: !!opt.harin };
        idleComposer('');
        appendMsg({ who: '나', text: opt.text, side: 'mine' });
        moveDist(opt.harin ? -0.22 : 0.2);
        field.set(inside(S.dist), { duration: 2000 });
        if (!(await wait(800, id))) return;
        for (const r of (opt.harin ? st.replies : st.missed)) {
          if (!(await other(r, id))) return;
          if (!(await wait(500, id))) return;
        }
        continue;
      }
      if (!(await other(st, id))) return;
      if (st.harin) { moveDist(0.06); field.set(inside(S.dist), { duration: 1600 }); }
      if (!(await wait(480, id))) return;
    }
    if (answered() < 3) { moveDist(0.1); field.set(inside(S.dist), { duration: 1600 }); }
    endComposer(T.chat1End, '계속', 'toReveal');
  }

  async function runChat2(id) {
    const choiceOf = (k) => T.chat1.find((s) => s.choice === k);
    for (const st of T.chat2) {
      if (id !== RUN) return;
      if (st.thought) {
        appendThought(st.thought);
        if (!(await wait(1500, id))) return;
        continue;
      }
      if (st.me) {
        const a = S.answers[st.me] || { text: '', harin: false };
        if (!(await other({ who: '당신', text: a.text }, id))) return;
        if (!(await wait(600, id))) return;
        const ch = choiceOf(st.me);
        for (const r of (a.harin ? ch.replies : ch.missed)) {
          if (r.who === ONE) { if (!(await harinTypes(r.text, id))) return; }
          else if (!(await other(r, id))) return;
          if (!(await wait(500, id))) return;
        }
        appendThought(a.harin ? st.reached : st.missed);
        if (!(await wait(1500, id))) return;
        continue;
      }
      if (st.end) {
        const n = answered();
        if (!(await (n >= 2 ? harinTypes('다들 잘 자~', id) : harinTypes('', id, '잘 자~')))) return;
        if (!(await wait(500, id))) return;
        appendThought(T.endThought[n]);
        if (!(await wait(1600, id))) return;
        continue;
      }
      if (st.who === ONE) {
        if (!(await harinTypes(st.text, id, st.draft))) return;
        if (!(await wait(700, id))) return;
        continue;
      }
      if (!(await other(st, id))) return;
      if (!(await wait(450, id))) return;
    }
    endComposer('', '계속', 'toMirror');
  }

  async function runChat3(id) {
    const C3 = T.chat3;
    appendSys(C3.intro, true);
    if (!(await wait(900, id))) return;
    const missed = KEYS.filter((k) => !(S.answers[k] && S.answers[k].harin));
    for (const k of missed) {
      const m = C3.moments[k];
      for (const c of m.context) {
        appendMsg({ who: c.who, text: c.text, focus: c.focus });
        if (!(await wait(420, id))) return;
      }
      const text = await askWrite(m);
      if (text === null || id !== RUN) return;
      idleComposer('');
      chatEl().querySelectorAll('.msg.focus').forEach((e) => e.classList.remove('focus'));
      appendMsg({ who: '나', text, side: 'mine' });
      if (!(await wait(700, id))) return;
      for (const r of m.replies) {
        if (!(await other(r, id))) return;
        if (!(await wait(420, id))) return;
      }
      moveDist(-0.3);
      field.set(withOne(S.dist, '나'), { duration: 1500 });
      if (!(await wait(700, id))) return;
    }
    field.set(together(), { duration: 1800, outer: 0.85 });
    appendSys(C3.end, true);
    if (!(await wait(700, id))) return;
    endComposer('', '계속', 'toMessage');
  }


  /* ---------- 밤으로 넘어가는 원형 전환: 하린의 원에서 퍼진다 ---------- */
  function linkHarin() {
    if (S.linked) return;
    S.linked = true;
    field.disableDrag();
    field.set(together(), { duration: 1300, outer: 0.85, theta: 0 });
    setTimeout(() => field.pokeAll(1), 1250);
    setTimeout(() => { if (S.screen === 'message') go('message'); }, 1500);
  }

  /* ---------- 소속감 지도 ---------- */
  const MAPKEY = 'tsbu-map-added';
  const readAdded = () => { try { return JSON.parse(localStorage.getItem(MAPKEY) || 'null'); } catch (e) { return null; } };
  const writeAdded = (v) => { try { localStorage.setItem(MAPKEY, JSON.stringify(v)); } catch (e) { /* 무시 */ } };
  let graph = null;
  async function initMap() {
    const cv = $('#mapCanvas'); if (!cv || !window.TSBUMap) return;
    graph = new window.TSBUMap.Graph(cv, { bg: '#F9F8FC' });
    const added = readAdded();
    const btn = $('#addMap');
    if (added) markAdded();
    const data = await window.TSBUMap.load();
    S.mapOnline = !!data;
    if (data) {
      graph.setData(data, added && added.ts);
      window.TSBUMap.legend($('#mapLegend'), data);
    } else {
      // 지도를 불러올 수 없으면(저장소 미연결·네트워크 문제) 깨진 화면 대신 구역을 감춰요.
      const box = cv.closest('.mapbox'); if (box) box.hidden = true;
    }
  }
  function markAdded() {
    const btn = $('#addMap'); const done = $('#mapDone');
    if (btn) btn.hidden = true;
    if (done) done.hidden = false;
  }
  async function addToMap() {
    const btn = $('#addMap'); if (!btn || btn.disabled) return;
    const type = S.commit === 'custom' ? 'custom' : S.commit;
    btn.disabled = true; btn.textContent = '더하는 중이에요…';
    const res = await window.TSBUMap.add(type);
    if (res && res.ok) {
      writeAdded(res.mine);
      if (graph) graph.setData(res, res.mine.ts);
      window.TSBUMap.legend($('#mapLegend'), res);
      markAdded();
      toast('내 약속이 지도에 더해졌어요');
    } else {
      btn.disabled = false; btn.textContent = '내 약속을 지도에 더하기';
      toast(res && res.error === 429 ? '잠시 뒤에 다시 눌러 주세요' : '지금은 지도에 더하지 못했어요');
    }
  }

  /* ---------- 화면 전환 ---------- */
  let swapTimer = null;
  function go(screen, { fade = true } = {}) {
    RUN++;
    clearTimeout(filmTimer);
    if (S.pending) { const p = S.pending; S.pending = null; p(null); }
    S.screen = screen;
    S.fast = false; S.hold = false;
    const isChat = !!CHAT[screen];
    field.disableDrag();
    document.body.classList.toggle('night', screen === 'reveal' || screen === 'chat2');
    setNote('');
    renderTop();
    stageFor(screen);
    const apply = () => {
      app.classList.toggle('chatmode', isChat);
      app.classList.toggle('commitmode', screen === 'commit');
      app.dataset.screen = screen;
      panel.classList.remove('out');
      window.scrollTo(0, 0);
      if (isChat) {
        renderChat(screen);
        CHAT[screen](RUN);
        return;
      }
      const view = SCREENS[screen]();
      panel.innerHTML = view.html;
      actions.innerHTML = view.actions;
      if (screen === 'film') startFilmTimer();
      if (screen === 'result') initMap();
      if (fade) {
        const h = panel.querySelector('h1, h2, .chapter, .stat, .film-when');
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
    clearTimeout(filmTimer);
    const s = sheet(`<h2>여기서 멈춰도 괜찮아요.</h2>
      <p>이야기는 언제든 처음부터 다시 볼 수 있어요.</p>
      <div class="btns"><button class="btn btn-primary" data-close data-x="resume">이어서 보기</button>
      <button class="btn btn-ghost" data-x="restart">처음으로</button></div>`);
    s.scrim.querySelector('[data-x="restart"]').addEventListener('click', () => { s.close(); restart(); });
    s.scrim.querySelector('[data-x="resume"]').addEventListener('click', () => { if (S.screen === 'film') startFilmTimer(); });
  }
  /* ---------- 검수용 섹션 이동 ---------- */
  // 하린에게 보낸 답장 수(n)에 맞춰 대화방 답을 채우고, 원의 거리를 대화방과 같은 규칙으로 계산해요.
  function simulateAnswers(n) {
    S.answers = {}; S.dist = 0.3;
    let used = 0;
    T.chat1.forEach((st) => {
      if (st.choice) {
        const harin = used < n;
        const opt = harin ? st.options.find((o) => o.harin) : st.options.find((o) => !o.harin);
        if (harin) used++;
        S.answers[st.choice] = { text: opt.text, harin: !!opt.harin };
        moveDist(opt.harin ? -0.22 : 0.2);
      } else if (st.harin) moveDist(0.06);
    });
    if (answered() < 3) moveDist(0.1);
  }
  function openReview() {
    const n0 = Object.keys(S.answers).length ? answered() : 0;
    const items = [
      ['intro', '처음 화면', ''], ['film', '배경 장면', ''],
      ['chat1', '1. 대화방', '', 1], ['reveal', '반전', '모두에게 즐거운 밤이었을까요?'],
      ['chat2', '2. 하린의 화면', '', 1], ['mirror', '거울', '답장을 받은 건 N개'],
      ['chat3', '3. 다시, 그 순간', '놓친 순간 쓰기', 1], ['link', '하린의 원 잇기', '끌어서 잇는 단계'],
      ['message', '메시지', '세 줄 메시지'], ['commit', '4. 내가 실천할 행동', '', 1],
      ['result', '결과', '실천 카드, 소속감 지도'],
    ];
    const s = sheet(`<div class="review-sheet"><h2>섹션 바로 가기</h2>
      <p class="small">검수용이에요. 주소에 ?review 를 붙였을 때만 보여요.</p>
      <h3>하린에게 보낸 답장 수</h3>
      <div class="seg" role="group" aria-label="하린에게 보낸 답장 수">${[0, 1, 2, 3].map((n) => `<button data-n="${n}" aria-pressed="${n === n0}">${n}개</button>`).join('')}</div>
      <div class="jumps">${items.map(([id, t, sub, ch]) => `<button data-go="${id}" class="${ch ? 'ch' : ''}">${t}${sub ? `<small>${sub}</small>` : ''}</button>`).join('')}</div>
      <label class="fast"><input type="checkbox" id="rfast" ${S.rfast ? 'checked' : ''}> 대화 아주 빠르게 보기</label>
      <div class="btns"><button class="btn btn-ghost" data-close>닫기</button></div></div>`);
    let n = n0;
    const root = s.scrim;
    const sync = () => {
      root.querySelectorAll('.seg button').forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.n) === n));
      const c3 = root.querySelector('[data-go="chat3"]');
      c3.disabled = n === 3;
      c3.querySelector('small').textContent = n === 3 ? '세 번 모두 답하면 건너뛰어요' : `놓친 순간 ${3 - n}개 쓰기`;
    };
    sync();
    root.querySelectorAll('.seg button').forEach((b) => b.addEventListener('click', () => { n = Number(b.dataset.n); sync(); }));
    root.querySelector('#rfast').addEventListener('change', (e) => { S.rfast = e.target.checked; });
    root.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => {
      const to = b.dataset.go;
      s.close();
      simulateAnswers(n);
      clearTimeout(filmTimer);
      if (to === 'intro') { restart(); return; }
      if (to === 'film') { S.filmIdx = 0; go('film'); return; }
      if (to === 'chat1') { S.answers = {}; S.dist = 0.3; go('chat1'); return; }
      if (to === 'link') { S.linked = false; go('message'); return; }
      if (to === 'message') { S.linked = true; go('message'); return; }
      if (to === 'result' && !S.commit) S.commit = 'look';
      go(to);
    }));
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
        <li>고른 답장과 직접 쓴 문장은 저장하거나 보내지 않아요. 페이지 방문 수는 익명으로 집계해요.</li>
        <li>'소속감 지도'에 더하기를 누른 경우에만 약속의 종류와 시각이 익명으로 저장돼요.</li>
        <li>모든 소외 경험을 트라우마로 보지 않아요. 다만 소외가 쌓이면 마음을 표현하고 도움을 청하기 어려워질 수 있다는 점에 주목했어요.</li>
        <li>등장인물과 대화는 실제 경험에서 출발해 누구도 특정되지 않도록 각색한 가상의 이야기예요.</li>
      </ul>
      <p class="small" style="margin-top:18px">${esc(T.meta.credit)}<br>${esc(T.meta.author)}, 2026</p>
      <div class="btns"><a class="btn btn-primary" href="/case">만든 과정 자세히 보기</a><button class="btn btn-ghost" data-close>닫기</button></div>`);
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
    const url = location.host || 'the-space-between-us-lilac.vercel.app';
    const s = sheet(`<h2>나의 실천 카드</h2><p class="small">만드는 중이에요…</p>`);
    let card;
    try { card = await window.TSBUShare.makeCard({ pledge: p.cardText || p.text, capacity: p.capLine, url, scene: shapeFor() }); }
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
    Object.assign(S, { answers: {}, dist: 0.3, commit: null, custom: '', filmIdx: 0, linked: false });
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
      case 'toFilm': track('/start'); S.filmIdx = 0; go('film'); break;
      case 'filmNext': nextFilm(); break;
      case 'filmSkip': S.filmIdx = T.film.length - 1; go('film'); break;
      case 'toChat1': S.answers = {}; S.dist = 0.3; go('chat1'); break;
      case 'reply': if (S.pending) { const p = S.pending; S.pending = null; p(b.dataset.i); } break;
      case 'suggest': {
        // 추천 문장은 입력칸에 채우기만 하고 키보드는 띄우지 않는다
        const inp = $('#liveInput'); if (!inp) break;
        if (document.activeElement === inp) inp.blur();
        inp.value = b.dataset.v; $('#liveSend').disabled = false;
        composer().querySelectorAll('[data-act="suggest"]').forEach((x) => x.setAttribute('aria-pressed', x === b));
        break;
      }
      case 'jump': S.hold = false; scrollChat(true); $('#jump').hidden = true; break;
      case 'toReveal': track('/reveal'); go('reveal'); break;
      case 'toChat2': go('chat2'); break;
      case 'toMirror': go('mirror'); break;
      case 'toChat3': go('chat3'); break;
      case 'toMessage': S.linked = false; go('message'); break;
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
      case 'linkNow': linkHarin(); break;
      case 'addMap': addToMap(); break;
      case 'card': openCard(); break;
      case 'copy': {
        const p = pledge();
        const ok = await copy(`나의 실천 약속: ${p.text}\n이 작은 행동으로 우리 사이의 거리를 좁혀 보겠습니다.\nTHE SPACE BETWEEN US ${location.origin}`);
        toast(ok ? '약속을 복사했어요' : '복사하지 못했어요. 길게 눌러 직접 복사해 주세요');
        break;
      }
      case 'shareLink': {
        const data = { title: 'THE SPACE BETWEEN US', text: '함께 있지만, 혼자였던 순간. 친구들의 단톡방에서 시작하는 이야기', url: location.origin + '/' };
        if (navigator.share) { try { await navigator.share(data); } catch (err) { /* 취소 */ } }
        else toast((await copy(data.url)) ? '링크를 복사했어요' : '링크를 복사하지 못했어요');
        break;
      }
      case 'hello': openHello(); break;
      case 'restart': restart(); break;
      case 'pause': openPause(); break;
      case 'about': openAbout(); break;
      case 'review': openReview(); break;
    }
  });
  document.addEventListener('submit', (e) => {
    if (e.target.id !== 'liveForm') return;
    e.preventDefault();
    const inp = $('#liveInput');
    const v = inp ? inp.value.trim() : '';
    if (!v || !S.pending) return;
    inp.blur();
    const p = S.pending; S.pending = null; p(v);
  });
  document.addEventListener('input', (e) => {
    if (e.target.id === 'liveInput') { $('#liveSend').disabled = !e.target.value.trim(); return; }
    if (e.target.id !== 'custom') return;
    S.custom = e.target.value;
    const c = $('#count'); if (c) c.textContent = S.custom.length;
    const btn = actions.querySelector('[data-act="toResult"]'); if (btn) btn.disabled = !commitValid();
  });

  go('intro', { fade: false });
})();
