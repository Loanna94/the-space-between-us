/* 원과 거리 — 공동체 시각화 엔진
   원 하나는 구성원 한 사람, 큰 원은 공동체, 선은 연결의 정도를 나타낸다.
   (상징적 연출이며 심리적 거리의 측정이 아니다.) */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const W = 400, H = 300, CX = 200, CY = 150, OUTER_R = 134;
  const COLORS = {
    member: '#7E98CC',
    one: '#7B5CC0',
    lilac: '#A994D6',
    ink: '#263057',
  };
  const IDS = ['o', 'm0', 'm1', 'm2', 'm3', 'm4'];
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const el = (name, attrs = {}, parent) => {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };

  /* ---------- 배치 ---------- */
  function memberPositions(count, cx, cy) {
    const rc = count <= 2 ? 22 : count === 3 ? 30 : 36;
    const out = [];
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / count + (count === 4 ? Math.PI / 4 : 0);
      out.push([cx + rc * Math.cos(a), cy + rc * Math.sin(a)]);
    }
    return out;
  }

  // 무리와 한 사람: 무리는 왼쪽에 모여 있고, 그 사람(o)은 distance만큼 떨어져 있다.
  function cluster({ size = 4, distance = 0.7, dash = 1, me = false, otherLabel = '', meLabel = '', otherRing = 0, linkAlpha = 0.85, otherColor = null, otherAlpha = 1 } = {}) {
    const members = size - 1;
    const C = [158, CY];
    const pos = memberPositions(members, C[0], C[1]);
    const nodes = {};
    let nearest = 0;
    pos.forEach((p, i) => {
      nodes['m' + i] = { x: p[0], y: p[1], color: COLORS.member, alpha: 1, ring: 0, label: '' };
      if (p[0] > pos[nearest][0] + 0.5 || (Math.abs(p[0] - pos[nearest][0]) < 0.5 && p[1] > pos[nearest][1])) nearest = i;
    });
    const ox = C[0] + lerp(64, 152, distance);
    nodes.o = { x: ox, y: CY + lerp(6, 18, distance), color: otherColor || COLORS.one, alpha: otherAlpha, ring: otherRing, label: otherLabel };
    if (me) {
      nodes['m' + nearest].ring = 1;
      nodes['m' + nearest].label = meLabel;
    }
    const links = [];
    for (let i = 0; i < members; i++) {
      const j = (i + 1) % members;
      if (members === 2 && i === 1) break;
      links.push({ a: 'm' + i, b: 'm' + j, dash: 0, alpha: 0.9 });
    }
    links.push({ a: 'm' + nearest, b: 'o', dash, alpha: linkAlpha });
    return { nodes, links, nearest: 'm' + nearest };
  }

  // 모두가 같은 원 위에: 결과 화면
  function ring({ size = 4, meLabel = '', otherLabel = '', otherColor = null } = {}) {
    const nodes = {};
    const ids = ['o'].concat(Array.from({ length: size - 1 }, (_, i) => 'm' + i));
    const r = 72;
    ids.forEach((id, i) => {
      const a = Math.PI / 2 + (i * 2 * Math.PI) / ids.length;
      nodes[id] = {
        x: CX + r * Math.cos(a),
        y: CY + r * Math.sin(a),
        color: id === 'o' ? (otherColor || COLORS.one) : COLORS.member,
        alpha: 1,
        ring: id === 'm0' && meLabel ? 1 : 0,
        label: id === 'm0' ? meLabel : id === 'o' ? otherLabel : '',
      };
    });
    const links = ids.map((id, i) => ({ a: id, b: ids[(i + 1) % ids.length], dash: 0, alpha: 0.9 }));
    return { nodes, links };
  }


  // 실천 약속마다 다른 모양 (구성원 m0=나, o=하린)
  function shape(kind) {
    const M = COLORS.member, O = COLORS.one;
    const N = (x, y, color, extra) => Object.assign({ x, y, color, alpha: 1, ring: 0, label: '' }, extra || {});
    const ME = { ring: 1, label: '나' };
    const L = (a, b, alpha = 0.9, dash = 0) => ({ a, b, dash, alpha });
    switch (kind) {
      case 'look': { // 둘러보기: 한 사람에게서 모두에게 선이 닿는 바퀴
        const r = 82;
        return {
          nodes: { m0: N(CX, CY, M, ME), m1: N(CX, CY - r, M), o: N(CX + r, CY, O), m2: N(CX, CY + r, M), m3: N(CX - r, CY, M) },
          links: [L('m0', 'm1'), L('m0', 'o'), L('m0', 'm2'), L('m0', 'm3'), L('m1', 'o', 0.45), L('o', 'm2', 0.45), L('m2', 'm3', 0.45), L('m3', 'm1', 0.45)],
        };
      }
      case 'feel': // 먼저 다가가기: 가장자리의 한 사람 곁에 나란히 선 두 원
        return {
          nodes: { m1: N(134, 98, M), m2: N(110, 150, M), m3: N(134, 202, M), m0: N(222, 150, M, ME), o: N(264, 150, O) },
          links: [L('m1', 'm2'), L('m2', 'm3'), L('m1', 'm0', 0.6), L('m3', 'm0', 0.6), L('m0', 'o')],
        };
      case 'ask': // 물어보기: 짐작 대신 물음이 모여 한 사람을 받쳐 주는 모양
        return {
          nodes: { o: N(CX, 98, O), m1: N(122, 140, M), m0: N(156, 202, M, ME), m2: N(244, 202, M), m3: N(278, 140, M) },
          links: [L('m1', 'm0'), L('m0', 'm2'), L('m2', 'm3'), L('m1', 'o', 0.55), L('m0', 'o', 0.55), L('m2', 'o', 0.55), L('m3', 'o', 0.55)],
        };
      case 'offer': // 다시 맞추기: 모두가 같은 선 위에 나란히
        return {
          nodes: { m1: N(88, CY, M), m0: N(144, CY, M, ME), o: N(CX, CY, O), m2: N(256, CY, M), m3: N(312, CY, M) },
          links: [L('m1', 'm0'), L('m0', 'o'), L('o', 'm2'), L('m2', 'm3')],
        };
      default:
        return ring({ size: 5, meLabel: '나' });
    }
  }

  /* ---------- 엔진 ---------- */
  class Field {
    constructor(svg) {
      this.svg = svg;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.setAttribute('role', 'img');
      this.outer = el('circle', { cx: CX, cy: CY, r: OUTER_R, class: 'f-outer' }, svg);
      this.gLinks = el('g', { class: 'f-links' }, svg);
      this.gNodes = el('g', { class: 'f-nodes' }, svg);
      this.nodes = {};
      IDS.forEach((id, i) => {
        const g = el('g', { class: 'f-node', 'data-id': id }, this.gNodes);
        const halo = el('circle', { r: 19, class: 'f-ring' }, g);
        const body = el('circle', { r: 12.5, class: 'f-body' }, g);
        const label = el('text', { class: 'f-label', 'text-anchor': 'middle' }, this.gNodes);
        this.nodes[id] = {
          g, halo, body, label,
          cur: { x: CX, y: CY, alpha: 0, ring: 0, rgb: hex2rgb(COLORS.member), la: 0 },
          from: null, to: null, text: '', phase: i * 1.7,
          wob: { x: 0, y: 0, vx: 0, vy: 0 }, drag: null,
        };
      });
      this.P = {};
      this.dragId = null; this.dragOpts = null; this.dragging = null;
      svg.addEventListener('pointerdown', (e) => this.onDown(e));
      svg.addEventListener('pointermove', (e) => this.onMove(e));
      svg.addEventListener('pointerup', (e) => this.onUp(e));
      svg.addEventListener('pointercancel', (e) => this.onUp(e, true));
      this.links = {};
      this.theta = { cur: 0, from: 0, to: 0 };
      this.outerAlpha = { cur: 0, from: 0, to: 0.5 };
      this.t0 = 0;
      this.dur = 1;
      this.tick = this.tick.bind(this);
      requestAnimationFrame(this.tick);
    }

    describe(text) {
      this.svg.setAttribute('aria-label', text);
    }

    /* ----- 손으로 건드리기 ----- */
    toSvg(e) {
      const pt = this.svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      const m = this.svg.getScreenCTM();
      return m ? pt.matrixTransform(m.inverse()) : { x: CX, y: CY };
    }
    nearest(x, y, maxD, skip) {
      let best = null, bd = maxD;
      IDS.forEach((id) => {
        if (id === skip || this.nodes[id].cur.alpha < 0.3 || !this.P[id]) return;
        const d = Math.hypot(this.P[id][0] - x, this.P[id][1] - y);
        if (d < bd) { bd = d; best = id; }
      });
      return best ? { id: best, d: bd } : null;
    }
    poke(id, strength = 1) {
      const kick = (nid, k) => {
        const w = this.nodes[nid].wob; const a = Math.random() * Math.PI * 2;
        w.vx += Math.cos(a) * 3.4 * k; w.vy += Math.sin(a) * 3.4 * k;
      };
      kick(id, strength);
      Object.values(this.links).forEach((L) => {
        if (L.to && L.to.alpha > 0) {
          if (L.a === id) kick(L.b, strength * 0.5);
          else if (L.b === id) kick(L.a, strength * 0.5);
        }
      });
    }
    pokeAll(strength = 1) { IDS.forEach((id) => { if (this.nodes[id].cur.alpha > 0.3) this.poke(id, strength * 0.6); }); }
    enableDrag(id, opts) {
      this.dragId = id; this.dragOpts = opts || {};
      this.svg.classList.add('f-draggable');
      this.nodes[id].g.classList.add('f-pulse');
    }
    disableDrag() {
      if (this.dragId) this.nodes[this.dragId].g.classList.remove('f-pulse');
      this.dragId = null; this.dragOpts = null; this.dragging = null;
      this.svg.classList.remove('f-draggable');
    }
    onDown(e) {
      const p = this.toSvg(e);
      const hit = this.nearest(p.x, p.y, 36);
      if (!hit) return;
      if (hit.id === this.dragId) {
        this.dragging = hit.id;
        this.nodes[hit.id].drag = { x: p.x, y: p.y };
        try { this.svg.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
        e.preventDefault();
        if (this.dragOpts.onStart) this.dragOpts.onStart();
      } else if (!reduceMotion) this.poke(hit.id);
    }
    onMove(e) {
      if (!this.dragging) return;
      const p = this.toSvg(e);
      this.nodes[this.dragging].drag = { x: Math.max(14, Math.min(W - 14, p.x)), y: Math.max(14, Math.min(H - 14, p.y)) };
      e.preventDefault();
    }
    onUp(e, cancelled) {
      if (!this.dragging) return;
      const id = this.dragging; const n = this.nodes[id];
      const dp = n.drag; this.dragging = null;
      // 놓은 자리에서 다음 움직임이 시작되도록 회전을 되돌려 기록
      const th = this.theta.cur, dx = dp.x - CX, dy = dp.y - CY;
      n.cur.x = CX + dx * Math.cos(-th) - dy * Math.sin(-th);
      n.cur.y = CY + dx * Math.sin(-th) + dy * Math.cos(-th);
      n.drag = null;
      const near = this.nearest(dp.x, dp.y, 999, id);
      if (this.dragOpts && this.dragOpts.onDrop) this.dragOpts.onDrop({ dist: near ? near.d : 999, cancelled: !!cancelled });
    }

    set(scene, { duration = 1100, theta = 0, outer = 0.5 } = {}) {
      const d = reduceMotion ? 0 : duration;
      const now = performance.now();
      this.t0 = now;
      this.dur = Math.max(d, 1);
      IDS.forEach((id) => {
        const n = this.nodes[id];
        const t = scene.nodes[id];
        n.from = Object.assign({}, n.cur, { rgb: n.cur.rgb.slice() });
        if (t) {
          n.to = { x: t.x, y: t.y, alpha: t.alpha ?? 1, ring: t.ring || 0, rgb: hex2rgb(t.color), la: t.label ? 1 : 0 };
          if (n.cur.alpha < 0.05) { n.from.x = t.x; n.from.y = t.y; }
          if (t.label) { n.text = t.label; n.label.textContent = t.label; }
        } else {
          n.to = Object.assign({}, n.cur, { alpha: 0, ring: 0, la: 0, rgb: n.cur.rgb.slice() });
        }
      });
      const want = {};
      scene.links.forEach((l) => { want[l.a + '|' + l.b] = l; });
      Object.keys(this.links).forEach((k) => {
        const L = this.links[k];
        L.from = { alpha: L.cur.alpha, dash: L.cur.dash };
        L.to = want[k] ? { alpha: want[k].alpha, dash: want[k].dash } : { alpha: 0, dash: L.cur.dash };
      });
      Object.keys(want).forEach((k) => {
        if (this.links[k]) return;
        const l = want[k];
        const line = el('line', { class: 'f-link' }, this.gLinks);
        this.links[k] = { a: l.a, b: l.b, line, cur: { alpha: 0, dash: l.dash }, from: { alpha: 0, dash: l.dash }, to: { alpha: l.alpha, dash: l.dash } };
      });
      this.theta.from = this.theta.cur; this.theta.to = theta;
      this.outerAlpha.from = this.outerAlpha.cur; this.outerAlpha.to = outer;
    }

    pos(n) {
      const th = this.theta.cur;
      const dx = n.cur.x - CX, dy = n.cur.y - CY;
      return [CX + dx * Math.cos(th) - dy * Math.sin(th), CY + dx * Math.sin(th) + dy * Math.cos(th)];
    }

    tick(now) {
      const p = ease(Math.min(1, (now - this.t0) / this.dur));
      IDS.forEach((id) => {
        const n = this.nodes[id];
        if (!n.to) return;
        const f = n.from, t = n.to, c = n.cur;
        c.x = lerp(f.x, t.x, p); c.y = lerp(f.y, t.y, p);
        c.alpha = lerp(f.alpha, t.alpha, p); c.ring = lerp(f.ring, t.ring, p); c.la = lerp(f.la, t.la, p);
        c.rgb = [0, 1, 2].map((i) => lerp(f.rgb[i], t.rgb[i], p));
      });
      this.theta.cur = lerp(this.theta.from, this.theta.to, p);
      this.outerAlpha.cur = lerp(this.outerAlpha.from, this.outerAlpha.to, p);

      const drift = reduceMotion ? 0 : 1;
      const P = {};
      IDS.forEach((id) => {
        const n = this.nodes[id];
        const w = n.wob;
        w.vx = w.vx * 0.86 - w.x * 0.09; w.vy = w.vy * 0.86 - w.y * 0.09;
        w.x += w.vx; w.y += w.vy;
        let x, y;
        if (n.drag) { x = n.drag.x; y = n.drag.y; }
        else {
          [x, y] = this.pos(n);
          x += Math.sin(now * 0.0007 + n.phase) * 1.2 * drift + w.x;
          y += Math.cos(now * 0.0009 + n.phase) * 1.2 * drift + w.y;
        }
        P[id] = [x, y];
        const c = n.cur;
        n.g.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
        n.g.style.opacity = c.alpha.toFixed(3);
        n.body.setAttribute('fill', `rgb(${c.rgb.map((v) => v | 0).join(',')})`);
        n.halo.style.opacity = c.ring.toFixed(3);
        n.label.setAttribute('x', x.toFixed(2));
        n.label.setAttribute('y', (y + 36).toFixed(2));
        n.label.style.opacity = (c.la * c.alpha).toFixed(3);
      });

      Object.keys(this.links).forEach((k) => {
        const L = this.links[k];
        L.cur.alpha = lerp(L.from.alpha, L.to.alpha, p);
        L.cur.dash = lerp(L.from.dash, L.to.dash, p);
        const a = P[L.a], b = P[L.b];
        const na = this.nodes[L.a].cur.alpha, nb = this.nodes[L.b].cur.alpha;
        L.line.setAttribute('x1', a[0].toFixed(2)); L.line.setAttribute('y1', a[1].toFixed(2));
        L.line.setAttribute('x2', b[0].toFixed(2)); L.line.setAttribute('y2', b[1].toFixed(2));
        const on = lerp(40, 1.5, L.cur.dash), off = lerp(0, 6, L.cur.dash);
        L.line.setAttribute('stroke-dasharray', `${on.toFixed(2)} ${off.toFixed(2)}`);
        L.line.style.opacity = (L.cur.alpha * Math.min(na, nb)).toFixed(3);
        if (p >= 1 && L.to.alpha === 0) { L.line.remove(); delete this.links[k]; }
      });
      this.outer.style.opacity = this.outerAlpha.cur.toFixed(3);
      this.P = P;
      requestAnimationFrame(this.tick);
    }
  }

  window.TSBUField = { Field, cluster, ring, shape, COLORS, CX, CY };
})();
