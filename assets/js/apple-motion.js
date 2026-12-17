// =============================================================================
// Apple Motion: the spring engine behind the interactive motion on this site.
//
// Anything a visitor can touch (dock icons, segmented thumb, sheet, filtered
// lists, portrait tilt) runs on a spring instead of a CSS transition. A spring
// starts from the value on screen, keeps its velocity when it gets a new target,
// and can be grabbed at any moment, so no animation has to finish first.
//
// Tuning uses Apple's two parameters:
//   damping   1 settles without overshoot, below 1 bounces. Go below 1 only
//             when the gesture itself carried momentum (a flick, a throw).
//   response  roughly the seconds it takes to reach the target.
// =============================================================================

window.AppleMotion = (function () {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const mix = (a, b, t) => a + (b - a) * t;

  // --- Ticker: one animation frame loop, asleep while nothing moves ----------
  const moving = new Set();
  let frame = 0;
  let lastTime = 0;

  function tick(now) {
    // After a stall (tab switch, long task) carry on from here instead of jumping.
    const dt = lastTime ? clamp((now - lastTime) / 1000, 0, 0.05) : 1 / 60;
    lastTime = now;
    moving.forEach((spring) => spring.step(dt));
    frame = moving.size ? requestAnimationFrame(tick) : 0;
    if (!frame) lastTime = 0;
  }

  // --- Spring ----------------------------------------------------------------
  class Spring {
    constructor({ value = 0, damping = 1, response = 0.35, precision = 0.1, onUpdate, onRest } = {}) {
      Object.assign(this, { value, target: value, velocity: 0, damping, response, precision, onUpdate, onRest });
    }

    get moving() {
      return moving.has(this);
    }

    // Head for a new target from the current value and velocity.
    // Options: velocity (units per second), damping, response.
    to(target, options) {
      Object.assign(this, options);
      this.target = target;
      if (reducedMotion.matches) {
        this.settle();
      } else {
        moving.add(this);
        if (!frame) frame = requestAnimationFrame(tick);
      }
      return this;
    }

    // Jump to a value: 1:1 finger tracking, or placing something without motion.
    set(value, velocity = 0) {
      moving.delete(this);
      this.value = this.target = value;
      this.velocity = velocity;
      if (this.onUpdate) this.onUpdate(value);
      return this;
    }

    settle() {
      this.set(this.target);
      if (this.onRest) this.onRest();
    }

    // Closed-form solution of a damped spring, so the curve is identical at any
    // frame rate and never becomes unstable.
    step(dt) {
      const w = (2 * Math.PI) / this.response;
      const offset = this.value - this.target;
      const v = this.velocity;
      let nextOffset;
      let nextVelocity;

      if (this.damping < 1) {
        const decay = this.damping * w;
        const wd = w * Math.sqrt(1 - this.damping * this.damping);
        const b = (v + decay * offset) / wd;
        const e = Math.exp(-decay * dt);
        const cos = Math.cos(wd * dt);
        const sin = Math.sin(wd * dt);
        nextOffset = e * (offset * cos + b * sin);
        nextVelocity = e * ((wd * b - decay * offset) * cos - (decay * b + wd * offset) * sin);
      } else {
        const b = v + w * offset;
        const e = Math.exp(-w * dt);
        nextOffset = e * (offset + b * dt);
        nextVelocity = e * (v - w * b * dt);
      }

      if (Math.abs(nextOffset) < this.precision && Math.abs(nextVelocity) < this.precision * 20) {
        this.settle();
        return;
      }
      this.value = this.target + nextOffset;
      this.velocity = nextVelocity;
      if (this.onUpdate) this.onUpdate(this.value);
    }
  }

  // --- Gestures --------------------------------------------------------------

  // Pointer velocity over the last ~80 ms in px/s. Zero if the finger paused
  // before letting go.
  class VelocityTracker {
    constructor() {
      this.samples = [];
    }

    add(event) {
      this.samples.push({ t: event.timeStamp, x: event.clientX, y: event.clientY });
      while (this.samples.length > 2 && event.timeStamp - this.samples[0].t > 80) this.samples.shift();
    }

    read(event) {
      const first = this.samples[0];
      const last = this.samples[this.samples.length - 1];
      if (!first || last.t === first.t || event.timeStamp - last.t > 80) return { x: 0, y: 0 };
      const seconds = (last.t - first.t) / 1000;
      return { x: (last.x - first.x) / seconds, y: (last.y - first.y) / seconds };
    }
  }

  // How far a flick would coast. Choose the landing spot from this projection,
  // not from the point where the finger lifted.
  const project = (velocity, deceleration = 0.99) => ((velocity / 1000) * deceleration) / (1 - deceleration);

  // Past an edge, follow less and less instead of stopping dead.
  const rubberband = (overshoot, dimension) =>
    (overshoot * dimension * 0.55) / (dimension + 0.55 * Math.abs(overshoot));

  // --- Reflow: lists that glide when a filter changes ------------------------
  // items: every element that can move, appear or disappear.
  // change(): applies the filter to the DOM.
  // Optional: an empty, inert `.filter-ghosts` layer inside root. Items that
  // leave fade out there, so the remaining ones can move in right away.
  const flights = new WeakMap();

  function flightOf(item) {
    let flight = flights.get(item);
    if (!flight) {
      flight = {
        y: new Spring({
          onUpdate: (y) => {
            item.style.translate = y ? `0 ${y.toFixed(2)}px` : '';
          },
        }),
        shown: new Spring({
          value: 1,
          precision: 0.002,
          onUpdate: (shown) => {
            item.style.opacity = shown < 1 ? Math.max(shown, 0).toFixed(3) : '';
            item.style.scale = shown < 1 ? mix(0.97, 1, shown).toFixed(4) : '';
          },
        }),
      };
      flights.set(item, flight);
    }
    return flight;
  }

  function leaveGhost(layer, origin, item, rect, opacity) {
    const ghost = item.cloneNode(true);
    ghost.removeAttribute('id');
    ghost.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
    Object.assign(ghost.style, {
      display: '',
      position: 'absolute',
      top: `${rect.top - origin.top}px`,
      left: `${rect.left - origin.left}px`,
      width: `${rect.width}px`,
      margin: '0',
      translate: '',
      scale: '',
    });
    layer.append(ghost);
    ghost.animate(
      [{ opacity, scale: 1 }, { opacity: 0, scale: 0.97 }],
      { duration: 200, easing: 'ease-out', fill: 'forwards' }
    ).onfinish = () => ghost.remove();
  }

  function reflow(root, items, change) {
    if (reducedMotion.matches) {
      change();
      return;
    }

    const rectOf = (item) => (item.getClientRects().length ? item.getBoundingClientRect() : null);
    const onScreen = (rect) => rect && rect.bottom > -60 && rect.top < window.innerHeight + 60;

    // 1. Where everything is on screen right now, mid-flight or not.
    const before = items.map(rectOf);
    const opacity = items.map((item) => Number(item.style.opacity || 1));

    // 2. Apply the filter and read the final layout.
    items.forEach((item) => {
      item.style.translate = '';
      item.style.scale = '';
    });
    change();
    const after = items.map(rectOf);

    // 3. Start each item from its old place. Items that would cross more than a
    //    screen fade in on the spot: a long flight is just noise.
    const layer = root.querySelector('.filter-ghosts');
    const origin = layer && layer.getBoundingClientRect();
    let cascade = 0;

    items.forEach((item, i) => {
      const { y, shown } = flightOf(item);
      const was = before[i];
      const is = after[i];
      const travel = was && is ? was.top - is.top : 0;
      const continues = was && is && Math.abs(travel) < window.innerHeight;

      if (!continues && layer && onScreen(was)) leaveGhost(layer, origin, item, was, opacity[i]);

      if (!is || !(onScreen(was) || onScreen(is))) {
        y.set(0);
        shown.set(1);
      } else if (continues) {
        const velocity = y.velocity;
        y.set(travel, velocity).to(0, { response: 0.42 });
        shown.to(1);
      } else {
        // Later items take slightly longer, which reads as a cascade.
        const response = 0.34 + Math.min(cascade++, 8) * 0.035;
        y.set(18).to(0, { response });
        shown.set(0).to(1, { response });
      }
    });
  }

  return { Spring, VelocityTracker, clamp, mix, project, rubberband, reflow, reducedMotion };
})();
