/* THE SPACE BETWEEN US — 체험 흐름 */
(function () {
  const T = window.TSBU_CONTENT;
  const { Field, cluster, ring } = window.TSBUField;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nl = (s) => esc(s).replace(/\n/g, '<br>');

  const field = new Field($('#stage'));
  const panel = $('#panel');
  const actions = $('#actions');
  const top = $('#top');

  const S = {
    screen: 'intro', rel: null, beat: 0,
    emotions: [], choice: null, explored: new Set(),
    commit: null, custom: '', met: new Set(),
  };
  const story = () => T.stories[S.rel];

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
    prologue: [0, 0], select: [1, -1], s1: [1, 1], switch: [2, 2], s2: [2, 2],
    s3: [3, 3], gap: [3, 3], commit: [4, 4], result: [5, -1],
  };
  function renderTop() {
    if (S.screen === 'intro') {
      top.innerHTML = `<span class="wordmark">THE SPACE BETWEEN US</span>
        <button class="icon-btn" data-act="about" aria-label="이 캠페인에 대해">${ICON.info}</button>`;
      return;
    }
    const [done, now] = PROG[S.screen];
    const segs = T.chapters.map((c, i) => `<span class="${i < done && i !== now ? 'done' : ''}${i === now ? 'now' : ''}" title="${c}"></span>`).join('');
    const label = now >= 0 ? `${now + 1}/5 ${T.chapters[now]}` : `${Math.min(done, 5)}/5`;
    top.innerHTML = `<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="5" aria-valuenow="${done}" aria-valuetext="${label}">${segs}</div>
      <button class="icon-btn" data-act="pause" aria-label="잠시 멈추기">${ICON.close}</button>`;
  }
  const ICON = {
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M12 11v6" stroke-linecap="round"/><circle cx="12" cy="7.6" r=".6" fill="currentColor"/></svg>',
  };

  /* ---------- 원 배치 ---------- */
  function stageFor(screen) {
    const size = S.rel ? story().size : 5;
    const PI = Math.PI;
    switch (screen) {
      case 'intro':
        field.set(cluster({ size: 6, distance: 0.72, dash: 1 }), { duration: 1400 });
        field.describe('여러 개의 원이 모여 있고, 한 원만 조금 떨어져 있어요.');
        break;
      case 'prologue': {
        const b = S.beat;
        if (b <= 1) field.set(ring({ size: 5, otherLabel: '나' }), { outer: b === 1 ? 0.7 : 0.5 });
        else if (b === 2) field.set(cluster({ size: 5, distance: 0.92, dash: 1, otherLabel: '나', linkAlpha: 0.6 }), { duration: 1600 });
        else field.set(cluster({ size: 5, distance: 0.92, dash: 1, me: true, meLabel: '나?', linkAlpha: 0.6 }), { duration: 1200 });
        field.describe(b <= 1 ? '원들이 하나의 고리로 이어져 있어요.' : '한 원이 같은 큰 원 안에 있지만 무리에서 멀어져 있어요.');
        break;
      }
      case 'select':
        field.set(cluster({ size: 5, distance: 0.6, dash: 1 }), { duration: 1000 });
        field.describe('무리에서 조금 떨어진 원이 하나 있어요.');
        break;
      case 's1':
        field.set(cluster({ size, distance: 0.88, dash: 1, otherLabel: '그 사람', otherRing: 1, linkAlpha: 0.7 }), { theta: 0 });
        field.describe('테두리가 있는 원, 그 사람은 큰 원 안에 있지만 무리와 멀리 떨어져 있어요.');
        break;
      case 'switch':
      case 's2':
        field.set(cluster({ size, distance: 0.88, dash: 1, me: true, meLabel: '나', otherLabel: '그 사람', linkAlpha: 0.7 }), { theta: PI, duration: screen === 'switch' ? 1900 : 600 });
        field.describe('자리가 바뀌었어요. 이제 당신은 무리 안쪽에 있고, 그 사람은 멀리 있어요.');
        break;
      case 's3': {
        const c = story().choices[S.choice];
        field.set(cluster({ size, distance: c.distance, dash: c.dash, me: true, meLabel: '나', otherLabel: '그 사람' }), { theta: PI, duration: 1300 });
        field.describe(c.distance > 0.7 ? '그 사람은 여전히 멀리 있어요.' : c.distance > 0.35 ? '그 사람과의 거리가 조금 가까워졌어요.' : '그 사람과의 거리가 가까워지고 선이 이어졌어요.');
        break;
      }
      case 'commit':
        field.set(cluster({ size, distance: 0.32, dash: 0.2, me: true, meLabel: '나', otherLabel: '그 사람' }), { theta: PI, duration: 1000 });
        break;
      case 'result':
        field.set(ring({ size, meLabel: '나' }), { theta: PI, duration: 1700, outer: 0.85 });
        field.describe('모든 원이 같은 원 위에서 서로 이어졌어요.');
        break;
    }
  }

  /* ---------- 화면 ---------- */
  const voice = (dot, who, body) => `<div class="voice"><div class="voice-who"><i class="dot ${dot}"></i>${esc(who)}</div>${body}</div>`;
  const glyph = (seen) => `<svg viewBox="0 0 64 48" aria-hidden="true">
      <circle cx="40" cy="38" r="18" fill="none" stroke="#809589" stroke-opacity=".45"/>
      <circle cx="18" cy="18" r="5" fill="#809589"/><circle cx="28" cy="13" r="5" fill="#809589"/><circle cx="24" cy="27" r="5" fill="#809589"/>
      <line x1="28" y1="27" x2="${seen ? 40 : 52}" y2="${seen ? 30 : 34}" stroke="#809589" stroke-width="1.4" stroke-dasharray="${seen ? '0' : '1.5 4'}" stroke-linecap="round"/>
      <circle cx="${seen ? 42 : 54}" cy="${seen ? 30 : 34}" r="5" fill="#CD986C"/></svg>`;
  const distGlyph = (c) => {
    const x = 8 + 14 + 56 * c.distance;
    const dash = c.dash > 0.6 ? '1.5 5' : c.dash > 0.1 ? '6 4' : '0';
    return `<svg viewBox="0 0 86 20" aria-hidden="true"><line x1="8" y1="10" x2="${x}" y2="10" stroke="#809589" stroke-width="1.6" stroke-dasharray="${dash}" stroke-linecap="round"/><circle cx="8" cy="10" r="5.5" fill="#809589"/><circle cx="${x}" cy="10" r="5.5" fill="#CD986C"/></svg>`;
  };

  const SCREENS = {
    intro() {
      return {
        html: `<div class="intro">
          <h1 class="display">${nl(T.meta.headline)}</h1>
          <p class="lede">${nl(T.meta.question)}</p>
          <ul class="notes">
            <li>가족, 친구, 직장 중 하나의 이야기를 골라 두 사람의 자리에서 바라보는 3분 정도의 체험이에요.</li>
            <li>언제든 멈출 수 있어요. 개인적인 경험을 적거나 공개할 필요는 없어요.</li>
            <li>고른 내용은 저장하거나 보내지 않아요.</li>
          </ul></div>`,
        actions: `<button class="btn btn-primary" data-act="start">이야기 시작하기</button>`,
      };
    },

    prologue() {
      const b = T.prologue[S.beat];
      const last = S.beat === T.prologue.length - 1;
      const lines = b.lines.map((l, i) => `<p style="animation-delay:${i * 0.55}s">${esc(l)}</p>`).join('');
      const ask = b.ask ? `<p class="ask" style="animation-delay:${b.lines.length * 0.55 + 0.4}s">${nl(b.ask)}</p>` : '';
      return {
        html: `<button class="prologue" data-act="${last ? 'toSelect' : 'beat'}" aria-label="다음">${lines}${ask}</button>`,
        actions: `<button class="btn btn-primary" data-act="${last ? 'toSelect' : 'beat'}">${last ? '이야기 고르기' : '다음'}</button>`,
      };
    },

    select() {
      const items = Object.keys(T.stories).map((k) => {
        const s = T.stories[k];
        const met = S.met.has(k);
        return `<button class="story" data-act="pick" data-rel="${k}">${glyph(met)}<div><b>${s.label}</b><span>${esc(s.teaser)}</span>${met ? '<span class="met">만나 본 이야기</span>' : ''}</div></button>`;
      }).join('');
      return {
        html: `<h2 class="title">어떤 관계의 이야기를\n만나볼까요?</h2>
          <div class="stories">${items}</div>
          <p class="small">세 이야기 모두 실제 경험에서 출발해, 누구도 특정되지 않도록 각색한 가상의 장면이에요.</p>`,
        actions: '',
      };
    },

    s1() {
      const s = story().s1;
      const chips = T.emotions.map((e) => `<button class="chip" data-act="emo" data-v="${e}" aria-pressed="${S.emotions.includes(e)}">${e}</button>`).join('');
      return {
        html: `<p class="chapter">그 사람의 자리</p>
          <p class="situation">${esc(s.situation)}</p>
          ${voice('sage', s.speaker + '의 말', `<p class="spoken">“${esc(s.spoken)}”</p>`)}
          ${voice('terra', '그 사람의 속마음', `<p class="inner">${nl(s.inner)}</p>`)}
          <p class="ask-q">이 사람은 어떤 마음이었을까요?</p>
          <p class="small">떠오르는 마음을 두 개까지 골라 주세요. 정답은 없어요.</p>
          <div class="chips" role="group" aria-label="마음 고르기">${chips}</div>
          <p class="reflect" aria-live="polite">${reflectText()}</p>`,
        actions: `<button class="btn btn-primary" data-act="toSwitch" ${S.emotions.length ? '' : 'disabled'}>자리를 바꿔 보기</button>`,
      };
    },

    switch() {
      return {
        html: `<h2 class="display" style="font-size:29px">이번에는\n자리를 바꿔 볼게요.</h2>
          <p class="lede">${esc(story().role)}</p>
          <div class="voice-who" style="margin-bottom:6px"><i class="dot me"></i>테두리가 있는 원이 당신이에요.</div>
          <div class="voice-who"><i class="dot terra"></i>방금 마음을 들여다본 그 사람이에요.</div>`,
        actions: `<button class="btn btn-primary" data-act="toS2">계속</button>`,
      };
    },

    s2() {
      const s = story().s2;
      const ch = story().choices.map((c, i) => `<button class="choice" role="radio" data-act="choose" data-i="${i}" aria-checked="${S.choice === i}">${esc(c.text)}${S.explored.has(i) ? '<span class="seen">살펴본 선택</span>' : ''}</button>`).join('');
      return {
        html: `<p class="chapter">다른 사람의 자리</p>
          <p class="situation">${esc(s.situation)}</p>
          ${voice('me', '나의 속마음', `<p class="inner">${nl(s.inner)}</p>`)}
          <p class="ask-q">당신이라면 어떻게 할까요?</p>
          <div class="choices" role="radiogroup" aria-label="행동 고르기">${ch}</div>`,
        actions: `<button class="btn btn-primary" data-act="toS3" ${S.choice === null ? 'disabled' : ''}>이렇게 해 볼게요</button>`,
      };
    },

    s3() {
      const c = story().choices[S.choice];
      const n = S.explored.size;
      const dots = [0, 1, 2].map((i) => `<i class="${S.explored.has(i) ? 'on' : ''}"></i>`).join('');
      const reply = (c.reply ? `<p class="spoken">“${esc(c.reply)}”</p>` : '') + (c.replyNote ? `<p class="note">${esc(c.replyNote)}</p>` : '');
      return {
        html: `<p class="chapter">선택이 만든 거리</p>
          <p class="picked">${esc(c.text)}</p>
          <dl class="ii">
            <div><dt>내 의도</dt><dd>${esc(c.intent)}</dd></div>
            <div><dt>닿을 수 있는 영향</dt><dd>${esc(c.impact)}</dd></div>
          </dl>
          ${voice('terra', '그 사람의 반응', reply)}
          <div class="explored"><span class="dots">${dots}</span>세 가지 선택 중 ${n}개를 살펴봤어요</div>`,
        actions: `<div class="btn-row">
            <button class="btn btn-ghost" data-act="again">${n < 3 ? '다른 선택 보기' : '다시 골라 보기'}</button>
            <button class="btn btn-primary" data-act="toGap">다음으로</button></div>`,
      };
    },

    gap() {
      const list = story().choices.map((c, i) => S.explored.has(i)
        ? `<li><span>${esc(c.text)}</span>${distGlyph(c)}</li>`
        : `<li class="unseen"><span>${esc(c.text)}</span><span class="small">살펴보지 않음</span></li>`).join('');
      return {
        html: `<h2 class="title">${nl(T.gap.title)}</h2>
          <p>${esc(T.gap.body)}</p>
          <ul class="dist-list" aria-label="살펴본 선택과 그 사람과의 거리">${list}</ul>
          <p class="small">원 사이의 거리는 정답이나 점수가 아니라, 선택이 닿을 수 있는 영향을 상징으로 보여 줘요.</p>`,
        actions: `<button class="btn btn-primary" data-act="toCommit">내가 만들어줄 자리로</button>`,
      };
    },

    commit() {
      const opts = T.commitments.map((c) => `<button class="choice" role="radio" data-act="commit" data-v="${c.id}" aria-checked="${S.commit === c.id}">${esc(c.text)}<span class="cap">${c.capacityKo} (${c.capacity})</span></button>`).join('');
      const custom = S.commit === 'custom'
        ? `<div class="custom"><label class="sr-only" for="custom">나의 약속 직접 쓰기</label>
            <textarea id="custom" maxlength="40" placeholder="예: 단톡방에 소식을 먼저 나누기">${esc(S.custom)}</textarea>
            <div class="count"><span id="count">${S.custom.length}</span>/40 · 이 문장은 이 기기 밖으로 나가지 않아요.</div></div>`
        : '';
      return {
        html: `<p class="chapter">내가 만들어줄 자리</p>
          <h2 class="title">나는 우리 사이의 거리를\n이렇게 바꿔 볼게요.</h2>
          <p class="small">일상에서 해 볼 행동 하나를 골라 주세요.</p>
          <div class="choices" role="radiogroup" aria-label="실천 약속 고르기">${opts}
            <button class="choice" role="radio" data-act="commit" data-v="custom" aria-checked="${S.commit === 'custom'}">직접 쓰기</button></div>
          ${custom}`,
        actions: `<button class="btn btn-primary" data-act="toResult" ${commitValid() ? '' : 'disabled'}>이 약속으로 할게요</button>`,
      };
    },

    result() {
      const p = pledge();
      const met = Object.keys(T.stories).map((k) => `<span class="${S.met.has(k) ? 'on' : ''}">${T.stories[k].label}${S.met.has(k) ? ' 이야기 완료' : ''}</span>`).join('');
      const left = Object.keys(T.stories).filter((k) => !S.met.has(k)).length;
      return {
        html: `<h2 class="display" style="font-size:30px">당신이 만들어줄 자리.</h2>
          <div class="pledge">
            <p class="lead">나의 실천 약속</p>
            <p class="text">${esc(p.text)}</p>
            <p class="sub">이 작은 행동으로 우리 사이의 거리를 바꿔 보겠습니다.</p>
            <p class="cap">이 약속이 키우는 힘: ${esc(p.cap)}</p>
          </div>
          <p class="small" style="margin:0 0 18px">소속감은 공동체가 함께 만들어가는 경험입니다.</p>
          <div style="display:grid;gap:10px">
            <button class="btn btn-primary" data-act="card">실천 카드 만들기</button>
            <div class="btn-row">
              <button class="btn btn-ghost" data-act="copy">약속 복사하기</button>
              <button class="btn btn-ghost" data-act="shareLink">캠페인 공유하기</button>
            </div>
            ${left ? `<button class="btn btn-ghost" data-act="other">다른 이야기 만나기</button>` : ''}
          </div>
          <div class="met-row" style="margin-top:18px">${met}</div>
          <p class="closing">${nl(T.closing)}</p>
          <div class="foot">
            <button class="link-btn" data-act="about">이 캠페인에 대해</button>
            <button class="link-btn" data-act="help">도움받을 곳</button>
            <button class="link-btn" data-act="restart">처음으로</button>
          </div>`,
        actions: '',
      };
    },
  };

  function reflectText() {
    if (!S.emotions.length) return '';
    if (S.emotions.includes('잘 모르겠어요')) {
      return '이름 붙이기 어려운 마음도 있어요. 그런 마음일수록 겉으로 잘 드러나지 않고, 곁에 있는 사람도 알아차리기 어려워요.';
    }
    return `${S.emotions.join(', ')}. 이런 마음은 대개 겉으로 잘 드러나지 않아요. 그 자리에 있던 누구도 몰랐을 수 있어요.`;
  }
  function commitValid() {
    if (!S.commit) return false;
    if (S.commit === 'custom') return S.custom.trim().length > 1;
    return true;
  }
  function pledge() {
    if (S.commit === 'custom') return { text: S.custom.trim(), cap: '관계적 포용 역량', capLine: '관계적 포용 역량' };
    const c = T.commitments.find((x) => x.id === S.commit);
    return { text: c.text, cap: `${c.capacityKo} (${c.capacity})`, capLine: `${c.capacityKo} · ${c.capacity}` };
  }

  /* ---------- 그리기 ---------- */
  let swapTimer = null;
  function go(screen, { fade = true, stage = true } = {}) {
    S.screen = screen;
    renderTop();
    if (stage) stageFor(screen);
    const view = SCREENS[screen]();
    const apply = () => {
      panel.innerHTML = view.html;
      actions.innerHTML = view.actions;
      panel.classList.remove('out');
      if (fade) {
        window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
        const h = panel.querySelector('h1, h2, .chapter, .prologue');
        if (h && document.activeElement && document.activeElement !== document.body) {
          h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true });
        }
      }
    };
    clearTimeout(swapTimer);
    if (fade) { panel.classList.add('out'); swapTimer = setTimeout(apply, 200); } else apply();
  }
  const refresh = () => go(S.screen, { fade: false, stage: false });

  /* ---------- 시트 ---------- */
  function sheet(html, { onClose } = {}) {
    const scrim = document.createElement('div');
    scrim.className = 'scrim';
    scrim.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
    document.body.appendChild(scrim);
    requestAnimationFrame(() => scrim.classList.add('on'));
    const prev = document.activeElement;
    const close = () => {
      scrim.classList.remove('on');
      setTimeout(() => scrim.remove(), 280);
      document.removeEventListener('keydown', onKey);
      if (prev && prev.focus) prev.focus({ preventScroll: true });
      if (onClose) onClose();
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    scrim.addEventListener('click', (e) => {
      if (e.target === scrim || e.target.closest('[data-close]')) close();
    });
    const f = scrim.querySelector('h2'); if (f) { f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); }
    return { scrim, close };
  }
  const helpList = () => `<ul class="help">${T.help.map((h) => `<li><a href="tel:${h.tel}">${h.name} ${h.tel}<span>${h.note}</span></a></li>`).join('')}</ul>`;

  function openPause() {
    const s = sheet(`<h2>여기서 멈춰도 괜찮아요.</h2>
      <p>이야기는 언제든 처음부터 다시 볼 수 있어요.</p>
      <h3>혼자 감당하기 어려운 마음이 들었다면</h3>${helpList()}
      <div class="btns"><button class="btn btn-primary" data-close>이어서 보기</button>
      <button class="btn btn-ghost" data-act="restart">처음으로</button></div>`);
    s.scrim.querySelector('[data-act="restart"]').addEventListener('click', () => { s.close(); restart(); });
  }
  function openAbout(focusHelp) {
    const s = sheet(`<h2>이 캠페인에 대해</h2>
      <p>THE SPACE BETWEEN US는 가족, 친구, 직장처럼 가까운 관계 안에서 생기는 ‘보이지 않는 소외’를 두 사람의 자리에서 바라보는 인터랙티브 소셜 캠페인이에요.</p>
      <p>분명 그 공동체의 구성원이었는데도 바깥에 있는 것처럼 느꼈던 개인적인 경험에서 출발했어요. 그리고 혹시 나도 누군가에게 그런 순간을 만들어준 적은 없었는지 묻고 싶었어요.</p>
      <h3>지키는 원칙</h3>
      <ul>
        <li>정답을 맞히거나 공감 능력을 진단하는 체험이 아니에요.</li>
        <li>고른 마음, 선택, 직접 쓴 문장은 저장하거나 보내지 않아요. 페이지 방문 수만 익명으로 집계해요.</li>
        <li>모든 소외 경험을 트라우마로 보지 않아요. 다만 소외가 쌓이면 마음을 표현하고 도움을 청하기 어려워질 수 있다는 점에 주목했어요.</li>
        <li>장면은 실제 경험에서 출발해 누구도 특정되지 않도록 각색한 가상의 이야기예요.</li>
      </ul>
      <h3 id="help-h">도움이 필요할 때</h3>${helpList()}
      <p class="small" style="margin-top:18px">${esc(T.meta.credit)}<br>${esc(T.meta.author)} · © 2026</p>
      <div class="btns"><button class="btn btn-ghost" data-close>닫기</button></div>`);
    if (focusHelp) setTimeout(() => s.scrim.querySelector('#help-h').scrollIntoView({ block: 'start' }), 60);
  }

  async function openCard() {
    const p = pledge();
    const url = location.host || 'the-space-between-us.vercel.app';
    const s = sheet(`<h2>나의 실천 카드</h2><p class="small">만드는 중이에요…</p>`);
    let card;
    try { card = await window.TSBUShare.makeCard({ pledge: p.text, capacity: p.capLine, url }); }
    catch (e) { s.scrim.querySelector('.sheet').innerHTML = `<h2>카드를 만들지 못했어요.</h2><p>다른 브라우저에서 다시 시도하거나, 약속 복사하기를 이용해 주세요.</p><div class="btns"><button class="btn btn-ghost" data-close>닫기</button></div>`; return; }
    const file = new File([card.blob], 'the-space-between-us-pledge.png', { type: 'image/png' });
    const canShare = navigator.canShare && navigator.canShare({ files: [file] });
    s.scrim.querySelector('.sheet').innerHTML = `<h2>나의 실천 카드</h2>
      <img class="card-preview" src="${card.dataUrl}" alt="나의 실천 약속: ${esc(p.text)}">
      <p class="small" style="text-align:center">스토리 크기 이미지예요. 이미지를 길게 눌러 저장할 수도 있어요.</p>
      <div class="btns">
        ${canShare ? '<button class="btn btn-primary" data-x="share">이미지 공유하기</button>' : ''}
        <a class="btn ${canShare ? 'btn-ghost' : 'btn-primary'}" href="${card.dataUrl}" download="the-space-between-us-pledge.png" style="text-decoration:none">이미지 저장하기</a>
        <button class="btn btn-ghost" data-close>닫기</button>
      </div>`;
    const sh = s.scrim.querySelector('[data-x="share"]');
    if (sh) sh.addEventListener('click', async () => {
      try { await navigator.share({ files: [file], title: 'THE SPACE BETWEEN US' }); } catch (e) { /* 취소 */ }
    });
  }

  let toastTimer;
  function toast(msg) {
    let t = $('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('on'), 1800);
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
    Object.assign(S, { rel: null, beat: 0, emotions: [], choice: null, explored: new Set(), commit: null, custom: '' });
    go('intro');
  }
  function resetStory() { Object.assign(S, { emotions: [], choice: null, explored: new Set(), commit: null, custom: '' }); }

  /* ---------- 동작 ---------- */
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    const act = b.dataset.act;
    switch (act) {
      case 'start': S.beat = 0; go('prologue'); break;
      case 'beat': S.beat = Math.min(S.beat + 1, T.prologue.length - 1); go('prologue'); break;
      case 'toSelect': go('select'); break;
      case 'pick':
        S.rel = b.dataset.rel; resetStory();
        track('/story/' + S.rel);
        go('s1'); break;
      case 'emo': {
        const v = b.dataset.v;
        if (S.emotions.includes(v)) S.emotions = S.emotions.filter((x) => x !== v);
        else if (v === '잘 모르겠어요') S.emotions = [v];
        else {
          S.emotions = S.emotions.filter((x) => x !== '잘 모르겠어요');
          S.emotions.push(v);
          if (S.emotions.length > 2) S.emotions.shift();
        }
        panel.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', S.emotions.includes(c.dataset.v)));
        panel.querySelector('.reflect').textContent = reflectText();
        actions.querySelector('[data-act="toSwitch"]').disabled = !S.emotions.length;
        break;
      }
      case 'toSwitch': go('switch'); break;
      case 'toS2': go('s2', { stage: true }); break;
      case 'choose':
        S.choice = +b.dataset.i;
        panel.querySelectorAll('.choice').forEach((c) => c.setAttribute('aria-checked', +c.dataset.i === S.choice));
        actions.querySelector('[data-act="toS3"]').disabled = false;
        break;
      case 'toS3': S.explored.add(S.choice); go('s3'); break;
      case 'again': S.choice = null; go('s2'); break;
      case 'toGap': go('gap', { stage: false }); break;
      case 'toCommit': go('commit'); break;
      case 'commit':
        S.commit = b.dataset.v;
        refresh();
        if (S.commit === 'custom') { const ta = $('#custom'); if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } }
        break;
      case 'toResult': S.met.add(S.rel); track('/complete'); go('result'); break;
      case 'card': openCard(); break;
      case 'copy': {
        const p = pledge();
        const ok = await copy(`나의 실천 약속: ${p.text}\n이 작은 행동으로 우리 사이의 거리를 바꿔 보겠습니다.\n— THE SPACE BETWEEN US ${location.origin}`);
        toast(ok ? '약속을 복사했어요' : '복사하지 못했어요. 길게 눌러 직접 복사해 주세요');
        break;
      }
      case 'shareLink': {
        const data = { title: 'THE SPACE BETWEEN US', text: '함께 있지만, 혼자였던 순간. 두 사람의 자리에서 바라보는 3분 이야기', url: location.origin + '/' };
        if (navigator.share) { try { await navigator.share(data); } catch (err) { /* 취소 */ } }
        else toast((await copy(data.url)) ? '링크를 복사했어요' : '링크를 복사하지 못했어요');
        break;
      }
      case 'other': resetStory(); S.rel = null; go('select'); break;
      case 'restart': restart(); break;
      case 'pause': openPause(); break;
      case 'about': openAbout(false); break;
      case 'help': openAbout(true); break;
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
