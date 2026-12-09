/* 소속감 지도 — 사람들이 고른 실천 약속이 그 모양 그대로 놓이고, 앞선 약속들과 이어지는 입체 지도
   저장되는 것: 약속의 종류와 시각뿐 (이름, 직접 쓴 문장, 고른 답장은 저장하지 않음) */
(function () {
  const TYPES = [
    { id: 'look', short: '흘려보낸 말 살피기', cap: '정보와 기회를 나누는 힘', color: '#5F95D6' },
    { id: 'feel', short: '먼저 안부 묻기', cap: '마음을 알아차리는 힘', color: '#7B5CC0' },
    { id: 'ask', short: '직접 물어보기', cap: '짐작에 앞서 듣는 힘', color: '#4E9EA0' },
    { id: 'offer', short: '함께할 방법 찾기', cap: '선택을 존중하는 힘', color: '#D9895E' },
    { id: 'custom', short: '직접 쓴 약속', cap: '관계적 포용 역량', color: '#9AA0BF' },
  ];
  const TYPE = Object.fromEntries(TYPES.map((t) => [t.id, t]));
  const INK = '#263057';
  const SHOW = 160;   // 화면에 놓는 최근 약속 수
  const MR = 23;      // 약속 모양 하나의 반지름(월드 단위)
  const LINK = 88;    // 모양 사이 연결선의 기본 길이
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

  /* ---------- 약속 모양: 실천 약속 화면의 원 배치를 그대로 가져와 정규화 ---------- */
  const GEO = {};
  function geo(kind) {
    if (GEO[kind]) return GEO[kind];
    const F = window.TSBUField;
    const sc = kind === 'custom' || !F ? (F ? F.ring({ size: 5, meLabel: '나' }) : null) : F.shape(kind);
    if (!sc) return (GEO[kind] = { pts: [{ x: 0, y: 0, one: false, me: true }], links: [] });
    const ids = Object.keys(sc.nodes);
    let cx = 0, cy = 0;
    ids.forEach((id) => { cx += sc.nodes[id].x; cy += sc.nodes[id].y; });
    cx /= ids.length; cy /= ids.length;
    let R = 1;
    ids.forEach((id) => { R = Math.max(R, Math.hypot(sc.nodes[id].x - cx, sc.nodes[id].y - cy)); });
    const at = Object.fromEntries(ids.map((id, i) => [id, i]));
    return (GEO[kind] = {
      pts: ids.map((id) => ({ x: (sc.nodes[id].x - cx) / R, y: (sc.nodes[id].y - cy) / R, one: id === 'o', me: !!sc.nodes[id].ring })),
      links: sc.links.map((l) => ({ a: at[l.a], b: at[l.b], alpha: l.alpha })),
    });
  }
  const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = hexRgb(a), B = hexRgb(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
  const hash = (n) => { let x = Math.floor(n) % 2147483647; x = (x * 48271) % 2147483647; x = (x * 48271) % 2147483647; return x; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  class Graph {
    constructor(canvas, opts = {}) {
      this.cv = canvas; this.ctx = canvas.getContext('2d');
      this.opts = opts;
      this.motifs = []; this.byKey = new Map(); this.edges = [];
      this.alpha = 1; this.view = { s: 0, yaw: 0.6, pitch: 0.32 };
      this.first = true; this.focus = null; this.ptr = null; this.idleUntil = 0;
      this.visible = true;
      this.resize = this.resize.bind(this);
      this.loop = this.loop.bind(this);
      window.addEventListener('resize', this.resize);
      this.resize();
      canvas.addEventListener('pointerdown', (e) => this.down(e));
      canvas.addEventListener('pointermove', (e) => this.move(e));
      canvas.addEventListener('pointerup', (e) => this.up(e));
      canvas.addEventListener('pointercancel', () => { this.ptr = null; });
      canvas.addEventListener('pointerleave', () => { this.hover = null; });
      this.hover = null; this.ripple = null; this.prevView = { yaw: this.view.yaw, pitch: this.view.pitch };
      if ('IntersectionObserver' in window) {
        new IntersectionObserver((es) => { this.visible = es[0].isIntersecting; }).observe(canvas);
      }
      requestAnimationFrame(this.loop);
    }
    resize() {
      const r = this.cv.getBoundingClientRect();
      const d = window.devicePixelRatio || 1;
      this.w = r.width; this.h = r.height;
      this.cv.width = Math.round(r.width * d); this.cv.height = Math.round(r.height * d);
      this.ctx.setTransform(d, 0, 0, d, 0, 0);
    }
    setData(data, meTs) {
      const list = ((data && data.recent) || []).filter((p) => TYPE[p.t]).slice(-SHOW);
      const now = performance.now();
      const step = reduceMotion ? 0 : Math.min(110, 2600 / Math.max(1, list.length));
      const keep = new Set();
      const next = [];
      list.forEach((p, i) => {
        const key = p.ts + ':' + p.t;
        keep.add(key);
        let m = this.byKey.get(key);
        if (!m) {
          const par = next[i - 1];
          const a = Math.random() * Math.PI * 2, b = Math.acos(Math.random() * 2 - 1);
          const r = par ? LINK * 0.8 : 0;
          m = {
            key, t: p.t, ts: p.ts, geo: geo(p.t),
            x: (par ? par.x : 0) + r * Math.sin(b) * Math.cos(a),
            y: (par ? par.y : 0) + r * Math.cos(b),
            z: (par ? par.z : 0) + r * Math.sin(b) * Math.sin(a),
            vx: 0, vy: 0, vz: 0,
            born: this.first ? now + i * step : now,
            col: TYPE[p.t].color, colOne: mix(TYPE[p.t].color, INK, 0.38),
            // 모양 속 원 하나하나가 제자리로 돌아가려는 용수철처럼 움직여요.
            soft: geo(p.t).pts.map(() => {
              const a2 = Math.random() * Math.PI * 2, r2 = reduceMotion ? 0 : 0.35 + Math.random() * 0.3;
              return { x: Math.cos(a2) * r2, y: Math.sin(a2) * r2, vx: 0, vy: 0, ph: Math.random() * Math.PI * 2 };
            }),
          };
          this.byKey.set(key, m);
        }
        m.me = !!(meTs && p.ts === meTs);
        next.push(m);
      });
      [...this.byKey.keys()].forEach((k) => { if (!keep.has(k)) this.byKey.delete(k); });
      this.motifs = next;
      // 앞사람의 약속과 잇고, 세 번째부터는 더 앞선 약속 하나와도 이어요(시각으로 정해져 누구에게나 같은 연결).
      this.edges = [];
      next.forEach((m, i) => {
        if (i >= 1) this.edges.push({ a: i - 1, b: i });
        if (i >= 3) { const j = hash(m.ts) % (i - 1); this.edges.push({ a: j, b: i }); }
      });
      this.first = false;
      this.alpha = 1;
      // 내 약속이 새로 놓이면 그 모양이 앞으로 오도록 돌리고, 힘 이름을 잠시 보여 줘요.
      const mi = next.findIndex((m) => m.me);
      if (mi > -1 && this.meKey !== next[mi].key) {
        this.meKey = next[mi].key;
        this.front = { i: mi, until: next[mi].born + 2600 };
        this.focus = { i: mi, until: next[mi].born + 4200 };
      }
    }
    step(now) {
      const M = this.motifs.filter((m) => now >= m.born);
      const a = this.alpha;
      for (let i = 0; i < M.length; i++) {
        const p = M[i];
        for (let j = i + 1; j < M.length; j++) {
          const q = M[j];
          let dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z;
          let d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < 1) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; dz = Math.random() - 0.5; d2 = 1; }
          if (d2 > 90000) continue;
          const d = Math.sqrt(d2);
          const f = (5200 * a) / d2;
          p.vx -= (dx / d) * f; p.vy -= (dy / d) * f; p.vz -= (dz / d) * f;
          q.vx += (dx / d) * f; q.vy += (dy / d) * f; q.vz += (dz / d) * f;
        }
      }
      this.edges.forEach((E) => {
        const p = this.motifs[E.a], q = this.motifs[E.b];
        if (!p || !q || now < q.born) return;
        const dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z; const d = Math.hypot(dx, dy, dz) || 1;
        const f = (d - LINK) * 0.018 * (0.3 + a);
        p.vx += (dx / d) * f; p.vy += (dy / d) * f; p.vz += (dz / d) * f;
        q.vx -= (dx / d) * f; q.vy -= (dy / d) * f; q.vz -= (dz / d) * f;
      });
      M.forEach((m) => {
        m.vx -= m.x * 0.0035; m.vy -= m.y * 0.0035; m.vz -= m.z * 0.0035;
        m.vx *= 0.84; m.vy *= 0.84; m.vz *= 0.84;
        m.x += m.vx; m.y += m.vy; m.z += m.vz;
      });
      // 원들의 말랑한 움직임: 제자리로 당기는 힘 + 감쇠, 돌릴 때는 살짝 뒤따라오는 출렁임
      const dyaw = this.view.yaw - this.prevView.yaw, dpitch = this.view.pitch - this.prevView.pitch;
      this.prevView = { yaw: this.view.yaw, pitch: this.view.pitch };
      const jx = Math.abs(dyaw) > 0.004 ? -dyaw * 0.45 : 0, jy = Math.abs(dpitch) > 0.004 ? -dpitch * 0.45 : 0;
      M.forEach((m) => {
        m.soft.forEach((d) => {
          d.vx = d.vx * 0.88 - d.x * 0.06 + jx;
          d.vy = d.vy * 0.88 - d.y * 0.06 + jy;
          d.x += d.vx; d.y += d.vy;
        });
      });
      this.alpha = Math.max(0.04, this.alpha * 0.993);
    }
    project(m) {
      const v = this.view;
      const cy = Math.cos(v.yaw), sy = Math.sin(v.yaw), cp = Math.cos(v.pitch), sp = Math.sin(v.pitch);
      const x1 = m.x * cy - m.z * sy, z1 = m.x * sy + m.z * cy;
      const y2 = m.y * cp - z1 * sp, z2 = m.y * sp + z1 * cp;
      const D = 560; const f = D / (D + z2);
      return { X: this.w / 2 + x1 * f * v.s, Y: this.h / 2 + y2 * f * v.s, f, z: z2 };
    }
    fit(now) {
      let R = 0;
      this.motifs.forEach((m) => { if (now >= m.born) R = Math.max(R, Math.hypot(m.x, m.y, m.z)); });
      R += MR * 1.3;
      const min = Math.min(this.w, this.h);
      const s = Math.min(min / (MR * 2 * 3.1), (min * 0.44) / R);
      const v = this.view;
      v.s = v.s ? v.s + (s - v.s) * 0.06 : s;
      this.R = R;
    }
    nodesOf(m, P) {
      const sz = MR * P.f * this.view.s * (m.me ? 1.2 : 1);
      const t = this.now || 0;
      const breathe = reduceMotion ? 1 : 1 + 0.025 * Math.sin(t / 1400 + m.ts % 7);
      return m.geo.pts.map((p, k) => {
        const d = m.soft[k];
        const wx = reduceMotion ? 0 : 0.055 * Math.sin(t / 900 + d.ph), wy = reduceMotion ? 0 : 0.055 * Math.cos(t / 1100 + d.ph * 1.3);
        return [P.X + (p.x * breathe + d.x + wx) * sz, P.Y + (p.y * breathe + d.y + wy) * sz];
      });
    }
    draw(now) {
      const c = this.ctx; c.clearRect(0, 0, this.w, this.h);
      const v = this.view;
      // 공동체라는 큰 원
      if (this.motifs.length) {
        c.globalAlpha = 0.18; c.strokeStyle = INK; c.lineWidth = 1;
        c.beginPath(); c.arc(this.w / 2, this.h / 2, Math.min(this.R * v.s, Math.min(this.w, this.h) * 0.48), 0, Math.PI * 2); c.stroke();
      }
      const P = this.motifs.map((m) => (now >= m.born ? this.project(m) : null));
      const pts = this.motifs.map((m, i) => (P[i] ? this.nodesOf(m, P[i]) : null));
      this.touch(P, pts, now);
      const depth = (f) => clamp((f - 0.72) / 0.5, 0.28, 1);
      // 약속과 약속을 잇는 선: 서로 가장 가까운 원끼리, 새 약속 쪽으로 자라나듯
      this.edges.forEach((E) => {
        const A = pts[E.a], B = pts[E.b]; if (!A || !B) return;
        let best = null, bd = Infinity;
        A.forEach((p) => B.forEach((q) => { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; if (d < bd) { bd = d; best = [p, q]; } }));
        const g = clamp((now - this.motifs[E.b].born) / 650, 0, 1);
        const [p, q] = best;
        if (!reduceMotion && g >= 1) {
          const ia = A.indexOf(p), ib = B.indexOf(q);
          const ux = q[0] - p[0], uy = q[1] - p[1], ul = Math.hypot(ux, uy) || 1;
          const da2 = this.motifs[E.a].soft[ia], db2 = this.motifs[E.b].soft[ib];
          const k2 = 0.0025;
          if (da2) { da2.vx += (ux / ul) * k2; da2.vy += (uy / ul) * k2; }
          if (db2) { db2.vx -= (ux / ul) * k2; db2.vy -= (uy / ul) * k2; }
        }
        c.globalAlpha = 0.34 * depth((P[E.a].f + P[E.b].f) / 2);
        c.strokeStyle = INK; c.lineWidth = 1;
        c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0] + (q[0] - p[0]) * g, p[1] + (q[1] - p[1]) * g); c.stroke();
      });
      // 먼 것부터 가까운 것 순서로 모양 그리기
      const order = this.motifs.map((m, i) => i).filter((i) => P[i]).sort((i, j) => P[j].z - P[i].z);
      order.forEach((i) => {
        const m = this.motifs[i], pr = P[i], N = pts[i];
        const grow = reduceMotion ? 1 : clamp((now - m.born - 250) / 500, 0, 1);
        if (grow <= 0) return;
        const da = m.me ? 1 : depth(pr.f);
        const sz = MR * pr.f * v.s * (m.me ? 1.2 : 1);
        const r = Math.max(1.6, 0.12 * sz) * grow;
        c.strokeStyle = m.col; c.lineWidth = Math.max(0.8, sz * 0.035);
        m.geo.links.forEach((l) => {
          c.globalAlpha = (l.alpha || 0.9) * 0.75 * da * grow;
          c.beginPath(); c.moveTo(N[l.a][0], N[l.a][1]); c.lineTo(N[l.b][0], N[l.b][1]); c.stroke();
        });
        m.geo.pts.forEach((p, k) => {
          c.globalAlpha = da;
          c.fillStyle = p.one ? m.colOne : m.col;
          c.beginPath(); c.arc(N[k][0], N[k][1], r, 0, Math.PI * 2); c.fill();
        });
        if (m.me) {
          const k = Math.max(0, m.geo.pts.findIndex((p) => p.me));
          const pulse = reduceMotion ? 0 : (Math.sin(now / 380) + 1) * 1.6;
          c.globalAlpha = 1; c.strokeStyle = INK; c.lineWidth = 1.6;
          c.beginPath(); c.arc(N[k][0], N[k][1], r + 4 + pulse, 0, Math.PI * 2); c.stroke();
          this.label('나', N[k][0], N[k][1] + r + 7, 700, 12);
        }
        if (this.focus && this.focus.i === i && now < this.focus.until) {
          const t = TYPE[m.t];
          this.label((m.me ? '나의 약속 · ' : '') + t.cap, pr.X, pr.Y - sz - 22, 600, 12);
        }
      });
      c.globalAlpha = 1;
    }
    label(text, x, y, weight, size) {
      const c = this.ctx;
      c.globalAlpha = 1;
      c.font = `${weight} ${size}px "Pretendard Variable", Pretendard, sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'top';
      c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = this.opts.bg || '#F4F3F9';
      c.strokeText(text, x, y); c.fillStyle = INK; c.fillText(text, x, y);
    }
    loop() {
      if (!this.cv.isConnected) { window.removeEventListener('resize', this.resize); return; }
      requestAnimationFrame(this.loop);
      if (!this.visible) return;
      const now = performance.now();
      if (this.w === 0) this.resize();
      const fr = this.front && this.motifs[this.front.i];
      if (fr && now < this.front.until && !this.ptr) {
        // 내 모양이 가장 앞(카메라 쪽)에 오는 각도로 천천히 돌기
        const target = Math.atan2(fr.x, fr.z) + Math.PI;
        let d = target - this.view.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
        this.view.yaw += d * (reduceMotion ? 1 : 0.05);
        this.view.pitch += (0.2 - this.view.pitch) * 0.05;
      } else if (!reduceMotion && !this.ptr && now > this.idleUntil) this.view.yaw += 0.0018;
      this.now = now;
      this.step(now); this.fit(now); this.draw(now);
    }
    // 마우스를 가까이 대면 원들이 살짝 비켜나고, 누르면 그 자리에서 물결처럼 퍼져요.
    touch(P, pts, now) {
      if (reduceMotion) { this.ripple = null; return; }
      const h = this.hover && now - this.hover.t < 1200 ? this.hover : null;
      const rp = this.ripple; this.ripple = null;
      if (!h && !rp) return;
      this.motifs.forEach((m, i) => {
        const N = pts[i]; if (!N) return;
        const sz = Math.max(8, MR * P[i].f * this.view.s);
        N.forEach((q, k) => {
          const d = m.soft[k];
          if (h && !this.ptr) {
            const dx = q[0] - h.x, dy = q[1] - h.y, dist = Math.hypot(dx, dy);
            if (dist < 46 && dist > 0.1) { const f = (1 - dist / 46) * 0.9 / sz; d.vx += (dx / dist) * f; d.vy += (dy / dist) * f; }
          }
          if (rp) {
            const dx = q[0] - rp.x, dy = q[1] - rp.y, dist = Math.hypot(dx, dy);
            if (dist < 110 && dist > 0.1) { const f = (1 - dist / 110) * 5 / sz; d.vx += (dx / dist) * f; d.vy += (dy / dist) * f; }
          }
        });
      });
    }
    down(e) {
      const rr = this.cv.getBoundingClientRect();
      this.ripple = { x: e.clientX - rr.left, y: e.clientY - rr.top };
      this.ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: this.view.yaw, pitch: this.view.pitch, moved: false };
      try { this.cv.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
    }
    move(e) {
      if (e.pointerType === 'mouse') { const rr = this.cv.getBoundingClientRect(); this.hover = { x: e.clientX - rr.left, y: e.clientY - rr.top, t: performance.now() }; }
      const p = this.ptr; if (!p || p.id !== e.pointerId) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (Math.abs(dx) + Math.abs(dy) > 5) p.moved = true;
      this.view.yaw = p.yaw + dx * 0.008;
      if (e.pointerType === 'mouse') this.view.pitch = clamp(p.pitch + dy * 0.006, -0.9, 0.9);
    }
    up(e) {
      const p = this.ptr; this.ptr = null;
      this.idleUntil = performance.now() + 2500;
      if (!p || p.moved) return;
      // 탭: 가장 가까운 모양의 힘 이름을 잠시 보여 줘요.
      const r = this.cv.getBoundingClientRect();
      const px = e.clientX - r.left, py = e.clientY - r.top;
      const now = performance.now();
      let best = null, bd = 26;
      this.motifs.forEach((m, i) => {
        if (now < m.born) return;
        const P = this.project(m);
        this.nodesOf(m, P).forEach((q) => { const d = Math.hypot(q[0] - px, q[1] - py); if (d < bd) { bd = d; best = i; } });
      });
      this.focus = best === null ? null : { i: best, until: now + 2600 };
    }
  }

  function icon(kind, color) {
    const g = geo(kind);
    const one = mix(color, INK, 0.38);
    const ls = g.links.map((l) => `<line x1="${g.pts[l.a].x.toFixed(3)}" y1="${g.pts[l.a].y.toFixed(3)}" x2="${g.pts[l.b].x.toFixed(3)}" y2="${g.pts[l.b].y.toFixed(3)}" stroke="${color}" stroke-width=".09" opacity="${(l.alpha || .9) * .8}"/>`).join('');
    const cs = g.pts.map((p) => `<circle cx="${p.x.toFixed(3)}" cy="${p.y.toFixed(3)}" r=".2" fill="${p.one ? one : color}"/>`).join('');
    return `<svg viewBox="-1.3 -1.3 2.6 2.6" aria-hidden="true">${ls}${cs}</svg>`;
  }

  function legend(el, data) {
    const counts = (data && data.counts) || {};
    const total = TYPES.reduce((s, t) => s + (counts[t.id] || 0), 0);
    const rows = TYPES.filter((t) => t.id !== 'custom' || counts.custom).map((t) => {
      const n = counts[t.id] || 0; const pct = total ? Math.round((n / total) * 100) : 0;
      return `<li>${icon(t.id, t.color)}<span>${t.short}<small>${t.cap}</small></span><b>${n}</b><em style="--w:${pct}%"></em></li>`;
    }).join('');
    el.innerHTML = `<p class="map-total">${total ? `지금까지 <b>${total}</b>명이 약속을 더했어요` : '아직 더해진 약속이 없어요. 첫 모양이 되어 주세요.'}</p><ul class="map-legend">${rows}</ul>`;
    return total;
  }

  window.TSBUMap = { TYPES, load, add, Graph, legend, icon };
})();
