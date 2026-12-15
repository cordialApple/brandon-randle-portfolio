(() => {
  const FILES = 'abcdefgh';
  const NS = 'http://www.w3.org/2000/svg';
  const DUR = 160;

  const BASE = '<path d="M22 79h56a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4v-5a4 4 0 0 1 4-4z"/>';
  const SHAPES = {
    p: '<path d="M37 79c0-14 4-24 9-29h8c5 5 9 15 9 29z"/><circle cx="50" cy="36" r="13"/>',
    r: '<path d="M30 79l4-36h32l4 36z"/><path d="M26 20h11v8h7v-8h12v8h7v-8h11v24H26z"/>',
    n: '<path d="M30 79c0-13 8-20 14-26-7 3-15 4-19-2-4-5 2-13 10-19l6-6 2-12 8 9c15 3 25 18 25 56z"/><circle class="d" cx="49" cy="33" r="3.5"/>',
    b: '<path d="M38 79l3-17h18l3 17z"/><path d="M50 16c13 9 18 25 12 38-2 5-6 8-12 8s-10-3-12-8c-6-13-1-29 12-38z"/><circle cx="50" cy="12" r="5"/><path class="d" d="M54 29l-10 12 3 2.5 10-12z"/>',
    q: '<path d="M27 79l-8-44 15 17 4-27 12 25 12-25 4 27 15-17-8 44z"/><circle cx="19" cy="33" r="5"/><circle cx="38" cy="23" r="5"/><circle cx="62" cy="23" r="5"/><circle cx="81" cy="33" r="5"/>',
    k: '<path d="M46 6h8v8h8v8h-8v24h-8V22h-8v-8h8z"/><path d="M28 79c-9-17-3-36 22-34 25-2 31 17 22 34z"/>',
  };
  const GLYPHS = {
    best: '<path d="M10 2.6l2.2 4.8 5.2.5-3.9 3.5 1.1 5.2L10 14l-4.6 2.6 1.1-5.2-3.9-3.5 5.2-.5z"/>',
    excellent: '<path d="M3.5 9h3v8h-3z"/><path d="M7.8 9l2.9-5.6c1.4 0 2.1 1 1.8 2.4L12 8.2h3.8a1.6 1.6 0 0 1 1.6 1.9l-1.1 5.3a2 2 0 0 1-2 1.6H7.8z"/>',
    good: '<path d="M4.8 10.4l3.4 3.3 7-7" style="fill:none;stroke:#fff;stroke-width:2.8;stroke-linecap:round;stroke-linejoin:round"/>',
    mistake: '<text x="10" y="15.4" text-anchor="middle" font-size="15" font-weight="800" font-family="system-ui,sans-serif">?</text>',
    book: '<path d="M2.8 5.2c2.6-1.1 5.1-.9 7.2.9 2.1-1.8 4.6-2 7.2-.9v10.3c-2.6-1-5.1-.8-7.2 1-2.1-1.8-4.6-2-7.2-1z"/><path d="M10 6.2v10" style="stroke:var(--c);stroke-width:1.2"/>',
  };

  const START = 'wRa1 wNb1 wBc1 wQd1 wKe1 wBf1 wNg1 wRh1 wPa2 wPb2 wPc2 wPd2 wPe2 wPf2 wPg2 wPh2 ' +
    'bRa8 bNb8 bBc8 bQd8 bKe8 bBf8 bNg8 bRh8 bPa7 bPb7 bPc7 bPd7 bPe7 bPf7 bPg7 bPh7';

  const PROJECTS = {
    race: { label: 'race', text: 'Two cars, one pipeline', metric: '18 sessions', kind: 'book' },
    bms: { label: 'BMS', text: 'Cell 43 warned a session early', metric: '84 cells', kind: 'good' },
    peek: { label: 'Peekbar', text: 'Tab activation rewrite', metric: '539→95 ms', kind: 'best' },
    mcp: { label: 'interview', text: 'One storage contract', metric: '19 MCP tools', kind: 'excellent' },
    prod: { label: 'RoyOMartin', text: 'MQTT → SQL Server ingest', metric: 'In production', kind: 'best' },
  };

  const h = (tag, cls, html) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };

  function banner({ label = '', text = '', metric = '', kind = '', tone = '', bare = false } = {}) {
    const e = h('div', `bn ${tone}${bare ? ' bare' : ''}`,
      bare ? '<span class="bn-b"><span class="bn-l"></span><span class="bn-t"></span><b class="bn-m"></b></span>'
        : '<span class="bn-l"></span><span class="bn-b"><span class="bn-t"></span><b class="bn-m"></b></span>');
    const body = e.querySelector('.bn-b');
    e._shift = 0;
    e.set = o => {
      if (o.label != null) e.querySelector('.bn-l').textContent = o.label;
      if (o.text != null) e.querySelector('.bn-t').textContent = o.text;
      if (o.metric != null) e.querySelector('.bn-m').textContent = o.metric;
      if (o.kind) e.style.setProperty('--m', `var(--${o.kind})`);
      if (e.isOpen) e.open();
      return e;
    };
    e.fit = (w = 0) => {
      const r = e.getBoundingClientRect(), cur = body.getBoundingClientRect().width;
      const over = r.left - e._shift + r.width - cur + w - (e.limit ?? document.documentElement.clientWidth - 8);
      e._shift = over > 0 ? -Math.min(over, r.left - e._shift - 8) : 0;
      e.style.translate = `${e._shift}px 0`;
    };
    e.open = () => {
      const w = body.scrollWidth + 2;
      e.fit(w);
      body.style.width = w + 'px';
      e.isOpen = true;
      e.classList.add('open');
    };
    e.close = () => {
      e.fit(0);
      body.style.width = '0px';
      e.isOpen = false;
      e.classList.remove('open');
    };
    return e.set({ label, text, metric, kind });
  }

  class Board {
    constructor(host, o = {}) {
      this.flipped = o.flipped ?? true;
      this.root = h('div', 'cb' + (this.flipped ? '' : ' unflip'));
      if (o.evalBar) {
        this.evalEl = h('div', 'cb-eval');
        this.evalFill = h('div', 'fill');
        this.evalScore = h('div', 'score');
        this.evalEl.append(this.evalFill, this.evalScore);
        this.root.append(this.evalEl);
      }
      this.el = h('div', 'cb-board');
      this.root.append(this.el);
      this.layer = {};
      for (const n of ['coords', 'hl', 'pieces', 'arrows', 'badges', 'banners']) {
        const l = n === 'arrows' ? document.createElementNS(NS, 'svg') : h('div');
        l.setAttribute('class', 'layer ' + n);
        if (n === 'arrows') l.setAttribute('viewBox', '0 0 800 800');
        this.el.append(l);
        this.layer[n] = l;
      }
      this.pieces = [];
      this.z = 1;
      this.drawCoords();
      this.el.addEventListener('click', e => this.onSquare?.(this.sqAt(e), e));
      this.el.addEventListener('pointermove', e => {
        if (e.target.closest('.bn')) return;
        const s = this.sqAt(e);
        if (s !== this._hov) { this._hov = s; this.onHover?.(s); }
      });
      this.el.addEventListener('pointerleave', () => { this._hov = null; this.onHover?.(null); });
      host.append(this.root);
    }

    cr(sq) {
      const f = FILES.indexOf(sq[0]), r = +sq[1] - 1;
      return this.flipped ? { c: 7 - f, r } : { c: f, r: 7 - r };
    }
    sq(c, r) { return this.flipped ? FILES[7 - c] + (r + 1) : FILES[c] + (8 - r); }
    sqAt(e) {
      const b = this.el.getBoundingClientRect();
      const c = Math.floor((e.clientX - b.left) / b.width * 8), r = Math.floor((e.clientY - b.top) / b.height * 8);
      return c >= 0 && c < 8 && r >= 0 && r < 8 ? this.sq(c, r) : null;
    }
    isLight(sq) { return (FILES.indexOf(sq[0]) + +sq[1]) % 2 === 0; }

    at(sq, layer, cls, html) {
      const { c, r } = this.cr(sq);
      const e = h('div', cls, html);
      e.style.left = c * 12.5 + '%';
      e.style.top = r * 12.5 + '%';
      this.layer[layer].append(e);
      return e;
    }
    drawCoords() {
      for (let i = 0; i < 8; i++) {
        const rk = this.sq(0, i), fl = this.sq(i, 7);
        this.at(rk, 'coords', 'co rk ' + (this.isLight(rk) ? 'on-l' : 'on-d'), rk[1]);
        this.at(fl, 'coords', 'co fl ' + (this.isLight(fl) ? 'on-l' : 'on-d'), fl[0]);
      }
    }

    load(spec) {
      this.layer.pieces.replaceChildren();
      this.pieces = spec.trim().split(/\s+/).map(t => {
        const p = { id: t, color: t[0], type: t[1].toLowerCase(), sq: t.slice(2) };
        p.el = h('div', 'pc ' + p.color, `<svg viewBox="0 0 100 100">${SHAPES[p.type]}${BASE}</svg>`);
        this.layer.pieces.append(p.el);
        this.put(p);
        return p;
      });
    }
    put(p) {
      p.el.hidden = !p.sq;
      if (!p.sq) return;
      const { c, r } = this.cr(p.sq);
      p.el.style.transform = `translate(${c * 100}%, ${r * 100}%)`;
    }
    jump(p) {
      p.el.style.transition = 'none';
      this.put(p);
      p.el.offsetWidth;
      p.el.style.transition = '';
    }
    pieceAt(sq) { return this.pieces.find(p => p.sq === sq); }
    play(from, to) {
      const p = this.pieceAt(from), x = this.pieceAt(to);
      if (!p) return null;
      if (x) { x.sq = null; setTimeout(() => this.put(x), DUR); }
      p.sq = to;
      p.el.style.zIndex = ++this.z;
      this.put(p);
      return { piece: p, captured: x };
    }
    snapshot() { return Object.fromEntries(this.pieces.map(p => [p.id, p.sq])); }
    restore(s, animate = true) {
      const run = () => {
        for (const p of this.pieces) {
          const to = s[p.id] ?? null;
          if (to === p.sq) continue;
          const was = p.sq;
          p.sq = to;
          if (!to) animate ? setTimeout(() => this.put(p), DUR) : this.put(p);
          else if (!was) this.jump(p);
          else { p.el.style.zIndex = ++this.z; this.put(p); }
        }
      };
      animate ? run() : this.instant(run);
    }
    instant(fn) {
      this.el.classList.add('instant');
      fn();
      this.el.offsetWidth;
      this.el.classList.remove('instant');
    }

    mark(sq, kind) { return this.at(sq, 'hl', 'hl ' + kind); }
    badge(sq, kind) {
      const { c, r } = this.cr(sq);
      const e = h('div', 'bdg ' + kind, `<svg viewBox="0 0 20 20">${GLYPHS[kind]}</svg>`);
      e.style.left = (c + 1) * 12.5 + '%';
      e.style.top = r * 12.5 + '%';
      this.layer.badges.append(e);
      return e;
    }
    clear(...layers) { for (const l of layers) this.layer[l].replaceChildren(); }

    arrow(from, to, color = 'amber') {
      const a = this.cr(from), b = this.cr(to);
      const P = (c, r) => [c * 100 + 50, r * 100 + 50];
      const pts = [P(a.c, a.r)];
      const dc = b.c - a.c, dr = b.r - a.r;
      if (Math.abs(dc * dr) === 2) pts.push(Math.abs(dr) > Math.abs(dc) ? P(a.c, b.r) : P(b.c, a.r));
      const [tx, ty] = P(b.c, b.r), [px, py] = pts.at(-1);
      const len = Math.hypot(tx - px, ty - py), ux = (tx - px) / len, uy = (ty - py) / len;
      const HL = 40, HW = 25, SW = 22;
      const bx = tx - ux * HL, by = ty - uy * HL;
      pts.push([bx, by]);
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'arrow');
      g.style.color = `var(--${color})`;
      g.innerHTML = `<polyline points="${pts.join(' ')}" fill="none" stroke="currentColor" stroke-width="${SW}" stroke-linejoin="miter"/>` +
        `<polygon fill="currentColor" points="${tx},${ty} ${bx - uy * HW},${by + ux * HW} ${bx + uy * HW},${by - ux * HW}"/>`;
      this.layer.arrows.append(g);
      return g;
    }

    banner(sq, opts = {}) {
      const { c, r } = this.cr(sq);
      const e = banner(opts);
      e.style.left = (c + 1) * 12.5 + '%';
      e.style.top = (r + .5) * 12.5 + '%';
      this.layer.banners.append(e);
      e.fit();
      if (opts.hover !== false) this.wire(e);
      return e;
    }
    wire(e) {
      e.addEventListener('mouseenter', () => e.open());
      e.addEventListener('mouseleave', () => { if (!e.pinned) e.close(); });
      e.addEventListener('click', ev => { ev.stopPropagation(); this.pin(e); });
    }
    pin(e, on = !e.pinned) {
      for (const o of this.layer.banners.children) if (o !== e && o.pinned) { o.pinned = false; o.close(); }
      e.pinned = on;
      on ? e.open() : e.close();
    }

    setEval(w, text) {
      if (!this.evalEl) return;
      const pct = Math.abs(w) === Infinity ? (w > 0 ? 100 : 0) : 50 + 50 * Math.tanh(w / 5);
      this.evalFill.style.height = pct + '%';
      const whiteAhead = w >= 0, atTop = this.flipped === whiteAhead;
      const s = this.evalScore;
      s.textContent = text ?? Math.abs(w).toFixed(1);
      s.className = 'score ' + (whiteAhead ? 'w' : 'b');
      s.style.top = atTop ? '3px' : '';
      s.style.bottom = atTop ? '' : '3px';
      return pct;
    }

    targets(sq) {
      const p = this.pieceAt(sq);
      if (!p) return [];
      const f = FILES.indexOf(sq[0]), r = +sq[1], out = [];
      const inside = (ff, rr) => ff >= 0 && ff < 8 && rr >= 1 && rr <= 8;
      const occ = (ff, rr) => inside(ff, rr) ? this.pieceAt(FILES[ff] + rr) : null;
      const add = (ff, rr) => {
        if (!inside(ff, rr)) return false;
        const o = occ(ff, rr);
        if (!o || o.color !== p.color) out.push(FILES[ff] + rr);
        return !o;
      };
      const ray = dirs => dirs.forEach(([df, dr]) => { let k = 1; while (add(f + df * k, r + dr * k)) k++; });
      const R = [[1, 0], [-1, 0], [0, 1], [0, -1]], B = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
      const N = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
      switch (p.type) {
        case 'r': ray(R); break;
        case 'b': ray(B); break;
        case 'q': ray([...R, ...B]); break;
        case 'n': N.forEach(([a, b]) => add(f + a, r + b)); break;
        case 'k': [...R, ...B].forEach(([a, b]) => add(f + a, r + b)); break;
        case 'p': {
          const d = p.color === 'w' ? 1 : -1, home = p.color === 'w' ? 2 : 7;
          if (inside(f, r + d) && !occ(f, r + d)) {
            out.push(FILES[f] + (r + d));
            if (r === home && !occ(f, r + 2 * d)) out.push(FILES[f] + (r + 2 * d));
          }
          for (const df of [-1, 1]) {
            const o = occ(f + df, r + d);
            if (o && o.color !== p.color) out.push(FILES[f + df] + (r + d));
          }
        }
      }
      return out;
    }
  }

  const wait = ms => new Promise(res => setTimeout(res, ms));

  window.Chess = { Board, banner, PROJECTS, GLYPHS, START, DUR, wait };
})();
