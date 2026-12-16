(() => {
  const SLOW_PCT = .35, FAST_PCT = .06;
  const SLOW_SPEED = .3, FAST_SPEED = 1.2;
  const GLIDE_START = 1.4, GLIDE_DRIFT = .5, GLIDE_END = .25, GLIDE_MAX = 3.5;
  const SPRING = 12, SPRING_BACK = 8;
  const WINDOW = 100, WHEEL_IDLE = 160, WHEEL_COOL = 280, WHEEL_REPEAT = 420, WHEEL_REPEAT_SLOW = 1400, WHEEL_STALL = 600, NOTCH = 40, WHEEL_TRAVEL = 560;

  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

  function threshold(speed) {
    const t = clamp((speed - SLOW_SPEED) / (FAST_SPEED - SLOW_SPEED), 0, 1);
    return SLOW_PCT + (FAST_PCT - SLOW_PCT) * t;
  }

  function movesFor(dist, vel) {
    const dir = Math.sign(dist), far = Math.abs(dist), whole = Math.floor(far);
    if (vel * dir < -SLOW_SPEED) return dir * whole;
    return dir * (whole + (far - whole >= threshold(Math.abs(vel)) ? 1 : 0));
  }

  class Speed {
    constructor() { this.s = []; }
    reset() { this.s = []; }
    add(t, d) { this.s.push([t, d]); }
    at(t) {
      this.s = this.s.filter(([x]) => x > t - WINDOW);
      return this.s.length ? this.s.reduce((a, [, d]) => a + d, 0) / Math.max(50, t - this.s[0][0]) * 1000 : 0;
    }
  }

  function create({ count, top, step, instant = false }) {
    const last = count - 1;
    let pos = 0, goal = 0, vel = 0, raf = 0, then = 0, wrote = 0, foreign = 0, k = SPRING;

    const write = () => {
      wrote = top() + pos * step();
      scrollTo({ top: wrote, behavior: 'instant' });
    };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };

    function tick(now) {
      const dt = Math.min(.04, (now - then) / 1000);
      then = now;
      const x = pos - goal, c = vel + k * x, e = Math.exp(-k * dt), side = Math.sign(x), was = pos;
      pos = clamp(goal + (x + c * dt) * e, 0, last);
      vel = (vel - k * c * dt) * e;
      if (Math.abs(vel) > GLIDE_MAX) {
        vel = Math.sign(vel) * GLIDE_MAX;
        pos = clamp(was + vel * dt, 0, last);
      }
      if (goal === base && vel * side < 0 && Math.abs(vel) < GLIDE_END) {
        pos -= side * (GLIDE_END - Math.abs(vel)) * dt;
        if ((pos - goal) * side < 0) pos = goal;
      }
      const done = pos === goal && goal === base || Math.abs(pos - goal) < .001 && Math.abs(vel) < .02;
      if (done) { pos = goal; vel = 0; }
      write();
      raf = done ? 0 : requestAnimationFrame(tick);
    }

    function aim(to, v = vel) {
      clearTimeout(foreign);
      goal = clamp(to, 0, last);
      vel = v;
      if (instant) { stop(); pos = goal; vel = 0; write(); return; }
      if (!raf) { then = performance.now(); raf = requestAnimationFrame(tick); }
    }

    let base = 0;
    function go(i, v = vel) {
      const from = base;
      base = clamp(Math.round(i), 0, last);
      const gap = base - pos, dir = Math.sign(gap);
      k = base === from && v * dir <= 0 ? SPRING_BACK : SPRING;
      const floor = base === from ? 0 : GLIDE_START;
      aim(base, dir * Math.min(Math.max(v * dir, floor), k * Math.abs(gap)));
    }

    const wheel = { speed: new Speed(), dist: 0, dir: 0, seen: -1e9, fired: -1e9, locked: false, size: 0, sizes: [], peak: 0, low: 0, idle: 0 };
    addEventListener('wheel', e => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
      e.preventDefault();
      const w = wheel, now = e.timeStamp, dir = Math.sign(e.deltaY);
      const d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? innerHeight : 1) / Math.min(step(), WHEEL_TRAVEL);
      const gap = now - w.seen, size = Math.abs(e.deltaY);
      const stalledTail = w.locked && gap < WHEEL_STALL && !e.deltaMode && size < NOTCH && size <= w.size;
      w.size = size;
      w.sizes = [...w.sizes.slice(-2), size];
      const push = w.sizes.reduce((a, b) => a + b, 0) / w.sizes.length;
      if ((gap > WHEEL_IDLE && !stalledTail) || dir !== w.dir) {
        w.speed.reset();
        w.dist = 0;
        w.locked = false;
      }
      const rest = Math.min(gap, 60) / 1000;
      w.seen = now;
      w.dir = dir;
      w.speed.add(now, d);
      const speed = Math.abs(w.speed.at(now)), since = now - w.fired;

      if (w.locked) {
        if (push > w.peak) w.peak = w.low = push;
        w.low = Math.min(w.low, push);
        const newSwipe = w.low < w.peak * .7 && push > w.low * 1.5 && push - w.low > 3;
        const steady = since > (speed >= FAST_SPEED ? WHEEL_REPEAT : WHEEL_REPEAT_SLOW) && push > w.peak * .85;
        if (since < WHEEL_COOL || !(newSwipe || steady)) return;
        w.locked = false;
        w.dist = d;
      } else if (since < WHEEL_COOL) return;
      else w.dist += dir * Math.max(Math.abs(d), GLIDE_DRIFT * rest);

      clearTimeout(w.idle);
      if (Math.abs(w.dist) >= threshold(speed)) {
        w.locked = true;
        w.fired = now;
        w.peak = w.low = push;
        w.dist = 0;
        go(base + dir);
      } else {
        k = SPRING;
        aim(base + w.dist);
        w.idle = setTimeout(() => { w.dist = 0; go(base); }, WHEEL_IDLE);
      }
    }, { passive: false });

    let touch = null;
    const release = e => {
      const t = touch;
      touch = null;
      if (!t) return;
      const v = t.moved ? t.speed.at(e.timeStamp) : 0;
      go(base + movesFor(t.dist, v), v);
    };
    addEventListener('touchstart', e => {
      if (e.touches.length > 1 || (window.visualViewport?.scale ?? 1) > 1.01) { release(e); return; }
      stop();
      clearTimeout(foreign);
      const { clientX: x, clientY: y } = e.touches[0];
      touch = { x, y, at: y, from: pos, dist: 0, speed: new Speed(), moved: false };
    }, { passive: true });
    addEventListener('touchmove', e => {
      const t = touch;
      if (!t) return;
      const { clientX: x, clientY: y } = e.touches[0];
      const far = t.y - y;
      if (!t.moved) {
        if (Math.abs(x - t.x) > Math.abs(far)) return;
        if (far < 0 && t.from <= 0) { touch = null; return; }
      }
      if (e.cancelable) e.preventDefault();
      t.moved = true;
      t.speed.add(e.timeStamp, (t.at - y) / step());
      t.at = y;
      t.dist = far / step();
      pos = clamp(t.from + t.dist, 0, last);
      write();
    }, { passive: false });
    addEventListener('touchend', release);
    addEventListener('touchcancel', release);

    addEventListener('scroll', () => {
      if (raf || touch || Math.abs(scrollY - wrote) < 2) return;
      clearTimeout(foreign);
      foreign = setTimeout(() => {
        pos = clamp((scrollY - top()) / step(), 0, last);
        vel = 0;
        go(base + movesFor(pos - base, 0));
      }, WHEEL_IDLE);
    }, { passive: true });

    addEventListener('keydown', e => {
      if (e.key === ' ' && e.target.closest?.('a, button')) return;
      const d = { ArrowDown: 1, j: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, k: -1, PageUp: -1 }[e.key];
      if (!d || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      go(base + d);
    });

    return {
      go,
      jump(i) { stop(); base = goal = pos = clamp(i, 0, last); vel = 0; write(); },
      sync() { if (!touch) write(); },
    };
  }

  window.Stepper = { create, threshold, movesFor };
})();
