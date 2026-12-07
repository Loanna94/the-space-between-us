/* 실천 카드 — 인스타그램 스토리 크기(1080×1920) 이미지 만들기 */
(function () {
  const C = { ivory: '#F1EFE7', mist: '#DDE5DB', sage: '#809589', terra: '#CD986C', forest: '#344D41', ink2: '#55695D' };
  const SERIF = '"Hahmlet Variable", "Noto Serif KR", serif';
  const SANS = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", sans-serif';

  function wrap(ctx, text, maxW) {
    const out = [];
    text.split('\n').forEach((para) => {
      const words = para.split(' ');
      let line = '';
      words.forEach((w) => {
        const test = line ? line + ' ' + w : w;
        if (ctx.measureText(test).width <= maxW) { line = test; return; }
        if (line) out.push(line);
        if (ctx.measureText(w).width <= maxW) { line = w; return; }
        let chunk = '';
        for (const ch of w) {
          if (ctx.measureText(chunk + ch).width > maxW) { out.push(chunk); chunk = ch; } else chunk += ch;
        }
        line = chunk;
      });
      if (line) out.push(line);
    });
    return out;
  }

  function drawRing(ctx, cx, cy, r, n) {
    ctx.save();
    ctx.strokeStyle = C.sage;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.62, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 4;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = Math.PI / 2 + (i * 2 * Math.PI) / n;
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath(); ctx.stroke();
    ctx.globalAlpha = 1;
    pts.forEach((p, i) => {
      ctx.fillStyle = i === 0 ? C.terra : C.sage;
      ctx.beginPath(); ctx.arc(p[0], p[1], 34, 0, Math.PI * 2); ctx.fill();
    });
    // 나: 테두리
    const me = pts[1];
    ctx.strokeStyle = C.forest; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(me[0], me[1], 50, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  async function makeCard({ pledge, capacity, url }) {
    const W = 1080, H = 1920;
    try {
      await Promise.all([
        document.fonts.load(`500 70px ${SERIF}`, pledge + '같은 원 안에서, 다른 거리를 느끼다.'),
        document.fonts.load(`600 34px ${SANS}`, '나의 실천 약속 이 작은 행동으로 우리 사이의 거리를 바꿔 보겠습니다. THE SPACE BETWEEN US ' + capacity + url),
        document.fonts.load(`400 36px ${SANS}`, '이 작은 행동으로 우리 사이의 거리를 바꿔 보겠습니다.'),
      ]);
    } catch (e) { /* 기본 글꼴로 계속 */ }

    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = C.ivory; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';

    ctx.fillStyle = C.forest;
    ctx.font = `700 30px ${SANS}`;
    ctx.fillText('THE SPACE BETWEEN US', W / 2, 330);

    drawRing(ctx, W / 2, 640, 168, 6);

    ctx.fillStyle = C.ink2;
    ctx.font = `600 34px ${SANS}`;
    ctx.fillText('나의 실천 약속', W / 2, 1040);

    ctx.fillStyle = C.forest;
    ctx.font = `500 72px ${SERIF}`;
    const lines = wrap(ctx, pledge, 860);
    let y = 1150;
    lines.forEach((l) => { ctx.fillText(l, W / 2, y); y += 102; });

    y += 24;
    ctx.fillStyle = C.forest;
    ctx.font = `400 36px ${SANS}`;
    ['이 작은 행동으로', '우리 사이의 거리를 바꿔 보겠습니다.'].forEach((l) => { ctx.fillText(l, W / 2, y); y += 54; });

    if (capacity) {
      y += 30;
      ctx.fillStyle = C.ink2;
      ctx.font = `500 30px ${SANS}`;
      ctx.fillText(capacity, W / 2, y);
    }

    ctx.fillStyle = C.forest;
    ctx.font = `400 34px ${SERIF}`;
    ctx.fillText('같은 원 안에서, 다른 거리를 느끼다.', W / 2, 1660);
    ctx.fillStyle = C.ink2;
    ctx.font = `500 28px ${SANS}`;
    ctx.fillText(url, W / 2, 1712);

    const dataUrl = cv.toDataURL('image/png');
    const blob = await new Promise((res) => cv.toBlob(res, 'image/png'));
    return { dataUrl, blob };
  }

  window.TSBUShare = { makeCard };
})();
