/* 소속감 지도 — 사람들이 고른 실천 약속이 모여 이어지는 그래프
   저장되는 것: 약속의 종류와 시각뿐 (이름, 직접 쓴 문장, 고른 답장은 저장하지 않음) */
(function () {
  const TYPES = [
    { id: 'look', short: '묻힌 말 살피기', color: '#5F95D6' },
    { id: 'feel', short: '먼저 안부 묻기', color: '#7B5CC0' },
    { id: 'ask', short: '한 번 더 물어보기', color: '#4E9EA0' },
    { id: 'offer', short: '함께 날짜 조율하기', color: '#D9895E' },
    { id: 'custom', short: '직접 쓴 약속', color: '#9AA0BF' },
  ];
  const TYPE = Object.fromEntries(TYPES.map((t) => [t.id, t]));
  const INK = '#263057';
  const MAX = 300;
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  async function load() {
    try {
      const r = await fetch('/api/pledge', { cache: 'no-store' });
      if (!r.ok) return null;
      const j = await r.json();
      return j && j.ok ? j : null;
    } catch (e) { return null; }
  }
  async function add(type) {
    try {
      const r = await fetch('/api/pledge', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type }) });
      if (!r.ok) return { error: r.status };
      const j = await r.json();
      return j && j.ok ? j : { error: 'bad' };
    } catch (e) { return { error: 'network' }; }
  }

  class Graph {
    constructor(canvas, opts = {}) {
      this.cv = canvas; this.ctx = canvas.getContext('2d');
      this.opts = opts;
      this.nodes = new Map(); this.links = [];
      this.alpha = 1; this.view = { s: 1, x: 0, y: 0 };
      this.meKey = null; this.drag = null; this.t = 0;
      this.resize = this.resize.bind(this);
      this.loop = this.loop.bind(this);
      window.addEventListener('resize', this.resize);
      this.resize();
      canvas.addEventListener('pointerdown', (e) => this.down(e));
      canvas.addEventListener('pointermove', (e) => this.move(e));
      canvas.addEventListener('pointerup', () => this.up());
      canvas.addEventListener('pointercancel', () => this.up());
      requestAnimationFrame(this.loop);
    }
    resize() {
      const r = this.cv.getBoundingClientRect();
      const d = window.devicePixelRatio || 1;
      this.w = r.width; this.h = r.height;
      this.cv.width = Math.round(r.width * d); this.cv.height = Math.round(r.height * d);
      this.ctx.setTransform(d, 0, 0, d, 0, 0);
    }
    node(key, init) {
      if (!this.nodes.has(key)) {
        const a = Math.random() * Math.PI * 2, r = init.spawn || 40;
        this.nodes.set(key, Object.assign({ x: Math.cos(a) * r, y: Math.sin(a) * r, vx: 0, vy: 0, born: performance.now() }, init));
      }
      return Object.assign(this.nodes.get(key), init, { seen: true });
    }
    setData(data, meTs) {
      this.nodes.forEach((n) => { n.seen = false; });
      this.links = [];
      const counts = (data && data.counts) || {};
      const recent = ((data && data.recent) || []).slice(-MAX);
      this.node('center', { kind: 'center', r: 12, color: INK, label: '소속감', mass: 6, spawn: 0 });
      TYPES.forEach((t, i) => {
        if (t.id === 'custom' && !counts.custom && !recent.some((p) => p.t === 'custom')) return;
        const a = (i / TYPES.length) * Math.PI * 2 - Math.PI / 2;
        const hub = this.node('hub:' + t.id, { kind: 'hub', r: 8.5, color: t.color, label: t.short, mass: 3, spawn: 0 });
        if (!hub.placed) { hub.x = Math.cos(a) * 90; hub.y = Math.sin(a) * 90; hub.placed = true; }
        this.links.push({ a: 'center', b: 'hub:' + t.id, len: 92, k: 0.02, alpha: 0.4, color: INK });
      });
      let prev = null;
      recent.forEach((p) => {
        if (!TYPE[p.t]) return;
        const key = 'p:' + p.ts + ':' + p.t;
        const hubKey = 'hub:' + p.t;
        const isMe = meTs && p.ts === meTs;
        const n = this.node(key, { kind: 'p', r: isMe ? 6 : 3.6, color: TYPE[p.t].color, label: isMe ? '나' : '', mass: 1, me: isMe });
        if (n.spawnFrom === undefined) {
          const h = this.nodes.get(hubKey);
          if (h) { n.x = h.x + (Math.random() - 0.5) * 20; n.y = h.y + (Math.random() - 0.5) * 20; }
          n.spawnFrom = true;
        }
        this.links.push({ a: key, b: hubKey, len: 30 + Math.random() * 18, k: 0.03, alpha: 0.3, color: TYPE[p.t].color });
        if (prev) this.links.push({ a: prev, b: key, len: 46, k: 0.004, alpha: 0.12, color: INK });
        prev = key;
        if (isMe) this.meKey = key;
      });
      [...this.nodes.keys()].forEach((k) => { if (!this.nodes.get(k).seen) this.nodes.delete(k); });
      this.alpha = 1;
    }
    step() {
      const N = [...this.nodes.values()];
      const a = this.alpha;
      for (let i = 0; i < N.length; i++) {
        const p = N[i];
        for (let j = i + 1; j < N.length; j++) {
          const q = N[j];
          let dx = q.x - p.x, dy = q.y - p.y;
          let d2 = dx * dx + dy * dy;
          if (d2 < 1) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; d2 = 1; }
          if (d2 > 40000) continue;
          const f = (90 * a * (p.mass + q.mass) * 0.5) / d2;
          const d = Math.sqrt(d2);
          const fx = (dx / d) * f, fy = (dy / d) * f;
          p.vx -= fx / p.mass; p.vy -= fy / p.mass; q.vx += fx / q.mass; q.vy += fy / q.mass;
        }
      }
      this.links.forEach((L) => {
        const p = this.nodes.get(L.a), q = this.nodes.get(L.b);
        if (!p || !q) return;
        const dx = q.x - p.x, dy = q.y - p.y; const d = Math.hypot(dx, dy) || 1;
        const f = (d - L.len) * L.k * (0.3 + a);
        const fx = (dx / d) * f, fy = (dy / d) * f;
        p.vx += fx / p.mass; p.vy += fy / p.mass; q.vx -= fx / q.mass; q.vy -= fy / q.mass;
      });
      N.forEach((n) => {
        n.vx -= n.x * 0.0025 * (n.kind === 'center' ? 4 : 1); n.vy -= n.y * 0.0025 * (n.kind === 'center' ? 4 : 1);
        if (this.drag && this.drag.n === n) { n.x = this.drag.x; n.y = this.drag.y; n.vx = n.vy = 0; return; }
        n.vx *= 0.82; n.vy *= 0.82;
        n.x += n.vx; n.y += n.vy;
      });
      this.alpha = Math.max(reduceMotion ? 0 : 0.06, this.alpha * 0.992);
    }
    fit() {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      this.nodes.forEach((n) => { x0 = Math.min(x0, n.x - 20); x1 = Math.max(x1, n.x + 20); y0 = Math.min(y0, n.y - 26); y1 = Math.max(y1, n.y + 26); });
      if (!isFinite(x0)) return;
      const cap = Math.max(1.6, Math.min(this.w, this.h) / 190);
      const s = Math.min(cap, Math.min(this.w / (x1 - x0), this.h / (y1 - y0)));
      const v = this.view;
      v.s += (s - v.s) * 0.08;
      v.x += ((x0 + x1) / 2 - v.x) * 0.08; v.y += ((y0 + y1) / 2 - v.y) * 0.08;
    }
    toScreen(n) { const v = this.view; return [(n.x - v.x) * v.s + this.w / 2, (n.y - v.y) * v.s + this.h / 2]; }
    toWorld(px, py) { const v = this.view; return [(px - this.w / 2) / v.s + v.x, (py - this.h / 2) / v.s + v.y]; }
    draw() {
      const c = this.ctx; c.clearRect(0, 0, this.w, this.h);
      const now = performance.now();
      this.links.forEach((L) => {
        const p = this.nodes.get(L.a), q = this.nodes.get(L.b); if (!p || !q) return;
        const [x1, y1] = this.toScreen(p), [x2, y2] = this.toScreen(q);
        c.globalAlpha = L.alpha; c.strokeStyle = L.color; c.lineWidth = 1;
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      });
      c.globalAlpha = 1;
      const N = [...this.nodes.values()].sort((a, b) => (a.kind === 'p') - (b.kind === 'p')).reverse();
      N.forEach((n) => {
        const [x, y] = this.toScreen(n);
        const grow = Math.min(1, (now - n.born) / 600);
        const r = n.r * Math.max(0.6, Math.min(1.4, this.view.s)) * grow;
        c.fillStyle = n.color;
        c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
        if (n.me) {
          const pulse = reduceMotion ? 0 : (Math.sin(now / 380) + 1) * 2;
          c.strokeStyle = INK; c.lineWidth = 1.6;
          c.beginPath(); c.arc(x, y, r + 5 + pulse, 0, Math.PI * 2); c.stroke();
        }
        if (n.label) {
          c.font = `${n.kind === 'p' ? 700 : 600} ${n.kind === 'center' ? 13 : 11.5}px "Pretendard Variable", Pretendard, sans-serif`;
          c.textAlign = 'center'; c.textBaseline = 'top';
          c.lineWidth = 4; c.strokeStyle = this.opts.bg || '#F4F3F9'; c.lineJoin = 'round';
          c.strokeText(n.label, x, y + r + 5);
          c.fillStyle = INK; c.fillText(n.label, x, y + r + 5);
        }
      });
    }
    loop() {
      if (this.cv.isConnected) {
        if (this.w === 0) this.resize();
        this.step(); this.fit(); this.draw();
        requestAnimationFrame(this.loop);
      } else window.removeEventListener('resize', this.resize);
    }
    hit(e) {
      const r = this.cv.getBoundingClientRect();
      const px = e.clientX - r.left, py = e.clientY - r.top;
      let best = null, bd = 22;
      this.nodes.forEach((n) => { const [x, y] = this.toScreen(n); const d = Math.hypot(x - px, y - py); if (d < bd) { bd = d; best = n; } });
      return { n: best, px, py };
    }
    down(e) {
      const { n, px, py } = this.hit(e); if (!n) return;
      const [wx, wy] = this.toWorld(px, py);
      this.drag = { n, x: wx, y: wy };
      this.alpha = Math.max(this.alpha, 0.5);
      try { this.cv.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
    }
    move(e) {
      if (!this.drag) return;
      const r = this.cv.getBoundingClientRect();
      const [wx, wy] = this.toWorld(e.clientX - r.left, e.clientY - r.top);
      this.drag.x = wx; this.drag.y = wy; this.alpha = Math.max(this.alpha, 0.3);
    }
    up() { this.drag = null; }
  }

  function legend(el, data) {
    const counts = (data && data.counts) || {};
    const total = TYPES.reduce((s, t) => s + (counts[t.id] || 0), 0);
    const rows = TYPES.filter((t) => t.id !== 'custom' || counts.custom).map((t) => {
      const n = counts[t.id] || 0; const pct = total ? Math.round((n / total) * 100) : 0;
      return `<li><i style="background:${t.color}"></i><span>${t.short}</span><b>${n}</b><em style="--w:${pct}%"></em></li>`;
    }).join('');
    el.innerHTML = `<p class="map-total">${total ? `지금까지 <b>${total}</b>명이 약속을 더했어요` : '아직 더해진 약속이 없어요. 첫 원이 되어 주세요.'}</p><ul class="map-legend">${rows}</ul>`;
    return total;
  }

  window.TSBUMap = { TYPES, load, add, Graph, legend };
})();
