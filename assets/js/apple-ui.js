// =============================================================================
// Apple UI: interactive components of the site chrome and pages.
// Motion comes from the springs in apple-motion.js, looks from _academic.scss.
// Sections: toast, copy, scroll state, gliding pill, navbar, floating dock,
// segmented controls, WeChat sheet, theme reveal, cards, numbers, reveals.
// =============================================================================

(function () {
  const { Spring, VelocityTracker, clamp, mix, project, rubberband, reducedMotion } = window.AppleMotion;
  const root = document.documentElement;
  const all = (selector, scope) => Array.from((scope || document).querySelectorAll(selector));
  // Effects that chase the pointer are for a mouse, and off under reduced motion.
  const mayChase = (event) => event.pointerType === 'mouse' && !reducedMotion.matches;

  // --- Toast: opens from a round pill to fit its message, like Dynamic Island --
  const toast = document.getElementById('apple-toast');
  const toastText = document.getElementById('apple-toast-msg');
  const toastWidth = new Spring({
    damping: 0.82,
    response: 0.4,
    onUpdate: (width) => {
      toast.style.width = `${width.toFixed(1)}px`;
    },
  });
  let toastTimer = 0;

  function showToast(message) {
    if (!toast) return;
    const visible = toast.classList.contains('toast-visible');
    const pill = toast.offsetHeight;
    const current = visible ? toastWidth.value : pill;
    toastText.textContent = message;
    toast.style.width = '';
    const natural = toast.offsetWidth;
    toastWidth.set(current, toastWidth.velocity).to(natural);
    toast.classList.add('toast-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove('toast-visible');
      toastWidth.to(pill);
    }, 2400);
  }

  // --- Copy: email address and BibTeX ------------------------------------------
  function copyText(text, onDone) {
    const fallback = () => {
      const field = document.createElement('textarea');
      field.value = text;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();
      try {
        document.execCommand('copy');
      } catch (e) {}
      field.remove();
      onDone();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(onDone, fallback);
    } else {
      fallback();
    }
  }

  function initCopyButtons() {
    all('[data-copy-email]').forEach((button) => {
      const icon = button.querySelector('i');
      const idleIcon = icon.className;
      let timer = 0;
      button.addEventListener('click', () => {
        const email = button.getAttribute('data-copy-email');
        copyText(email, () => {
          showToast(`Email copied · ${email}`);
          button.classList.add('has-copied');
          icon.className = 'ti ti-check';
          window.clearTimeout(timer);
          timer = window.setTimeout(() => {
            button.classList.remove('has-copied');
            icon.className = idleIcon;
          }, 1800);
        });
      });
    });

    all('[data-copy-bibtex]').forEach((button) => {
      button.addEventListener('click', () => {
        const code = button.closest('.bibtex').querySelector('pre');
        if (!code) return;
        copyText(code.textContent.trim(), () => {
          showToast('BibTeX copied to clipboard');
          button.classList.add('has-copied');
          window.setTimeout(() => button.classList.remove('has-copied'), 1600);
        });
      });
    });
  }

  // --- Scroll state: navbar depth, dock progress ring, dock tucking ------------
  const navbar = document.getElementById('navbar');
  const dock = document.getElementById('apple-dock');
  const progressBar = document.getElementById('dock-progress-bar');
  const RING_CIRCUMFERENCE = 100.53;
  const smallScreen = window.matchMedia('(max-width: 575.98px)');
  let turnedAt = 0;

  // On small screens the dock steps aside while reading down. It returns on a
  // short scroll up, near either end of the page, and for keyboard focus.
  function tuckDock(y, end) {
    const tucked = dock.classList.contains('is-tucked');
    turnedAt = tucked ? Math.max(turnedAt, y) : Math.min(turnedAt, y);
    const mayTuck = smallScreen.matches && !reducedMotion.matches && y > 200 && y < end - 60;
    if (tucked ? mayTuck && turnedAt - y < 12 : mayTuck && y - turnedAt > 32) {
      if (!tucked) turnedAt = y;
      dock.classList.add('is-tucked');
    } else if (tucked) {
      turnedAt = y;
      dock.classList.remove('is-tucked');
    }
  }

  function updateScrollState() {
    const y = window.scrollY;
    const end = Math.max(root.scrollHeight - window.innerHeight, 1);
    if (navbar) navbar.classList.toggle('is-scrolled', y > 12);
    if (dock) {
      dock.classList.toggle('dock-top-visible', y > 200);
      tuckDock(y, end);
    }
    if (progressBar) {
      progressBar.style.strokeDashoffset = (RING_CIRCUMFERENCE * (1 - clamp(y / end, 0, 1))).toFixed(2);
    }
  }

  function initScrollState() {
    let waiting = false;
    const schedule = () => {
      if (waiting) return;
      waiting = true;
      requestAnimationFrame(() => {
        waiting = false;
        updateScrollState();
      });
    };
    updateScrollState();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    const topButton = document.getElementById('dock-back-to-top');
    if (topButton) {
      topButton.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
      });
    }
  }

  // --- Gliding pill: the highlight of the navbar and of segmented controls -----
  // Each edge runs on its own spring and the leading edge is quicker, so the pill
  // stretches like a drop of liquid while it travels.
  class GlidingPill {
    constructor(el) {
      const draw = () => {
        el.style.width = `${Math.max(this.right.value - this.left.value, 0).toFixed(2)}px`;
        // `translate`, not `transform`: the press scale must not shrink the offset.
        el.style.translate = `${this.left.value.toFixed(2)}px ${this.top.value.toFixed(2)}px`;
      };
      this.el = el;
      this.left = new Spring({ onUpdate: draw });
      this.right = new Spring({ onUpdate: draw });
      this.top = new Spring({ onUpdate: draw });
    }

    get centre() {
      return (this.left.value + this.right.value) / 2;
    }

    set(left, right) {
      this.left.set(left);
      this.right.set(right);
    }

    // Hand the finger's speed over to the springs; the next moveTo continues it.
    push(velocity) {
      this.left.velocity = velocity;
      this.right.velocity = velocity;
    }

    // thrown: the pill was flicked, so it may overshoot a little.
    moveTo(target, { animate = true, thrown = false } = {}) {
      if (!target || !target.offsetWidth) return;
      const left = target.offsetLeft;
      const right = left + target.offsetWidth;
      this.el.style.height = `${target.offsetHeight}px`;
      if (!animate || !this.el.classList.contains('is-ready')) {
        this.set(left, right);
        this.top.set(target.offsetTop);
        this.el.classList.add('is-ready');
        return;
      }
      const rightwards = (left + right) / 2 > this.centre;
      const damping = thrown ? 0.78 : 1;
      this.left.to(left, { damping, response: thrown ? 0.36 : rightwards ? 0.42 : 0.28 });
      this.right.to(right, { damping, response: thrown ? 0.36 : rightwards ? 0.28 : 0.42 });
      this.top.to(target.offsetTop, { response: 0.34 });
    }
  }

  // --- Navbar: the current-page pill slides to the link being opened -----------
  function initNavbar() {
    const list = document.querySelector('#navbar .navbar-nav');
    if (!list) return;
    const links = all('.nav-item:not(.nav-utility-group) > .nav-link', list);
    const current = links.find((link) => link.parentElement.classList.contains('active'));
    const expanded = window.matchMedia('(min-width: 768px)');

    const addPill = (className) => {
      const el = document.createElement('li');
      el.className = className;
      el.setAttribute('aria-hidden', 'true');
      list.prepend(el);
      return new GlidingPill(el);
    };
    const hover = addPill('nav-hover');
    const pill = addPill('nav-pill');

    const reset = () => {
      navbar.classList.toggle('has-pills', expanded.matches);
      pill.moveTo(current, { animate: false });
    };
    reset();
    window.addEventListener('resize', reset, { passive: true });
    if (document.fonts) document.fonts.ready.then(reset);
    // Back/forward cache: the page returns as it was left, pill mid-way.
    window.addEventListener('pageshow', (event) => event.persisted && reset());

    links.forEach((link) => {
      link.addEventListener('pointerenter', (event) => {
        if (event.pointerType !== 'mouse') return;
        hover.moveTo(link, { animate: hover.el.classList.contains('is-ready') });
      });
      link.addEventListener('click', (event) => {
        const newTab = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
        if (!newTab && !link.matches('[data-toggle]')) pill.moveTo(link);
      });
    });
    list.addEventListener('pointerleave', () => hover.el.classList.remove('is-ready'));
  }

  // --- Floating dock: macOS magnification --------------------------------------
  // Icons grow around the pointer and push their neighbours apart, while whatever
  // is under the pointer stays under it. Only transforms change, never layout.
  const MAGNIFY = 0.46; // extra size of the icon right under the pointer
  const REACH = 104; // px around the pointer that feel the lens

  function initDock() {
    if (!dock) return;
    const parts = Array.from(dock.children).map((el) => {
      const button = el.querySelector('.dock-btn');
      const part = { el, button, tip: el.querySelector('.dock-tip'), left: 0, width: 1 };
      if (button) {
        // Launch bounce: the icon hops and lands on the dock floor.
        part.hop = new Spring({
          damping: 0.32,
          response: 0.46,
          onUpdate: (y) => {
            button.style.translate = y ? `0 ${-Math.abs(y).toFixed(2)}px` : '';
          },
        });
        button.addEventListener('click', () => part.hop.to(0, { velocity: 330 }));
      }
      return part;
    });

    const draw = () => {
      const x = pointer.value;
      let total = 0;
      let before = 0; // growth on the left of the pointer
      parts.forEach((part) => {
        const distance = Math.abs(x - part.left - part.width / 2) / REACH;
        const lens = part.button && distance < 1 ? Math.cos((distance * Math.PI) / 2) ** 2 : 0;
        part.growth = part.width * MAGNIFY * lens * strength.value;
        total += part.growth;
        before += part.growth * clamp((x - part.left) / part.width, 0, 1);
      });
      let sum = 0;
      parts.forEach((part) => {
        part.el.style.translate = total ? `${(sum + part.growth / 2 - before).toFixed(2)}px` : '';
        if (part.button) {
          part.button.style.scale = part.growth ? (1 + part.growth / part.width).toFixed(4) : '';
          part.tip.style.translate = part.growth ? `0 ${-part.growth.toFixed(2)}px` : '';
        }
        sum += part.growth;
      });
      dock.style.setProperty('--dock-left', `${-before.toFixed(2)}px`);
      dock.style.setProperty('--dock-right', `${(before - total).toFixed(2)}px`);
    };
    const pointer = new Spring({ response: 0.07, onUpdate: draw });
    const strength = new Spring({ response: 0.24, precision: 0.002, onUpdate: draw });

    const measure = () => {
      parts.forEach((part) => {
        part.left = part.el.offsetLeft;
        part.width = Math.max(part.el.offsetWidth, 1);
      });
      draw();
    };
    new ResizeObserver(measure).observe(dock);
    measure();

    const lookAt = (x) => {
      if (strength.value < 0.02) pointer.set(x);
      else pointer.to(x);
      if (strength.target !== 1) strength.to(1);
    };
    const release = () => strength.to(0);

    dock.addEventListener('pointermove', (event) => {
      if (mayChase(event)) lookAt(event.clientX - dock.getBoundingClientRect().left);
    });
    dock.addEventListener('pointerleave', release);
    dock.addEventListener('focusin', (event) => {
      dock.classList.remove('is-tucked');
      const part = parts.find(({ el }) => el.contains(event.target));
      if (part && event.target.matches(':focus-visible') && !reducedMotion.matches) lookAt(part.left + part.width / 2);
    });
    dock.addEventListener('focusout', () => {
      if (!dock.matches(':hover')) release();
    });
  }

  // --- Segmented controls: tap a segment, or drag and flick the thumb ----------
  class SegmentedControl {
    constructor(el) {
      this.el = el;
      this.buttons = all('.segmented-btn', el);
      this.pill = new GlidingPill(el.querySelector('.segmented-thumb'));
      this.press = new Spring({
        value: 1,
        precision: 0.001,
        onUpdate: (scale) => {
          this.pill.el.style.scale = scale === 1 ? '' : scale.toFixed(4);
        },
      });
      this.drag = null;
      el.addEventListener('pointerdown', (event) => this.grab(event));
      el.addEventListener('pointermove', (event) => this.follow(event));
      el.addEventListener('pointerup', (event) => this.drop(event, true));
      el.addEventListener('pointercancel', (event) => this.drop(event, false));
      this.update(false);
    }

    get active() {
      return this.buttons.find((button) => button.classList.contains('active'));
    }

    update(animate) {
      if (this.drag && this.drag.moving) return;
      this.pill.moveTo(this.active, { animate });
    }

    grab(event) {
      const active = this.active;
      if (event.button !== 0 || !active || !active.contains(event.target)) return;
      this.el.setPointerCapture(event.pointerId);
      this.press.to(0.94, { damping: 1, response: 0.18 });
      this.drag = {
        id: event.pointerId,
        x: event.clientX,
        offset: 0,
        moving: false,
        tracker: new VelocityTracker(),
        // Dragging only makes sense while all segments share one row.
        stops: this.buttons.every((button) => button.offsetTop === active.offsetTop)
          ? this.buttons
              .filter((button) => !button.disabled)
              .map((button) => ({ button, x: button.offsetLeft + button.offsetWidth / 2, width: button.offsetWidth }))
          : [],
      };
      this.drag.tracker.add(event);
    }

    follow(event) {
      const drag = this.drag;
      if (!drag || event.pointerId !== drag.id || drag.stops.length < 2) return;
      drag.tracker.add(event);
      if (!drag.moving) {
        if (Math.abs(event.clientX - drag.x) < 6) return;
        drag.moving = true;
        drag.offset = event.clientX - this.pill.centre;
        this.el.classList.add('is-dragging');
      }

      const first = drag.stops[0];
      const last = drag.stops[drag.stops.length - 1];
      const wanted = event.clientX - drag.offset;
      const inside = clamp(wanted, first.x, last.x);

      // The width blends between the two segments around the finger.
      const right = drag.stops.find((stop) => stop.x >= inside) || last;
      const left = drag.stops[drag.stops.indexOf(right) - 1] || right;
      const t = left === right ? 0 : (inside - left.x) / (right.x - left.x);
      const half = mix(left.width, right.width, t) / 2;
      // Past either end the thumb squashes against the wall of the track.
      const squash = rubberband(wanted - inside, 26);
      this.pill.set(
        inside - half + (squash > 0 ? squash : squash * 0.2),
        inside + half + (squash > 0 ? squash * 0.2 : squash)
      );

      const near = (t < 0.5 ? left : right).button;
      this.buttons.forEach((button) => button.classList.toggle('is-near', button === near));
    }

    drop(event, commit) {
      const drag = this.drag;
      if (!drag || event.pointerId !== drag.id) return;
      this.drag = null;
      this.press.to(1, { damping: 0.7, response: 0.3 });
      if (!drag.moving) return;

      this.el.classList.remove('is-dragging');
      this.buttons.forEach((button) => button.classList.remove('is-near'));
      const velocity = drag.tracker.read(event).x;
      const landing = this.pill.centre + project(velocity);
      const nearest = drag.stops.reduce((best, stop) =>
        Math.abs(stop.x - landing) < Math.abs(best.x - landing) ? stop : best
      ).button;
      const target = commit ? nearest : this.active;
      this.pill.push(velocity);
      if (target !== this.active) target.click();
      this.pill.moveTo(target, { thrown: Math.abs(velocity) > 80 });

      // The browser may still send the click that belongs to this drag.
      const swallow = (click) => click.stopPropagation();
      this.el.addEventListener('click', swallow, { capture: true });
      window.setTimeout(() => this.el.removeEventListener('click', swallow, { capture: true }), 0);
    }
  }

  let segmentedControls = [];
  const updateSegmentedControls = (animate) => segmentedControls.forEach((control) => control.update(animate));
  // Pages call this after they move the `active` class.
  window.updateSegmentedControls = () => updateSegmentedControls(true);

  function initSegmentedControls() {
    segmentedControls = all('.segmented-control').map((el) => new SegmentedControl(el));
    const place = () => updateSegmentedControls(false);
    window.addEventListener('resize', place, { passive: true });
    if (document.fonts) document.fonts.ready.then(place);
  }

  // --- WeChat sheet: grows out of its trigger and returns to it ----------------
  // Drag the card anywhere and let go to throw it back; a small drag springs home.
  function initSheet() {
    const modal = document.getElementById('WeChatMod');
    if (!modal) return;
    const card = modal.querySelector('.wechat-card');
    const closeButton = modal.querySelector('.wechat-close');
    const triggers = all('[data-wechat-trigger]');
    const source = { x: 0, y: 0, scale: 0.2 };
    let trigger = null;
    let open = false;
    let drag = null;

    const pose = () => {
      const p = shown.value;
      const pulled = Math.hypot(pullX.value, pullY.value);
      card.style.translate = `${mix(source.x, 0, p) + pullX.value}px ${mix(source.y, 0, p) + pullY.value}px`;
      card.style.scale = Math.max(mix(source.scale, 1, p) * (1 - Math.min(pulled / 2600, 0.12)), 0.01);
      card.style.opacity = clamp(p * 3, 0, 1);
      modal.style.setProperty('--scrim', clamp(p, 0, 1) * (1 - Math.min(pulled / 520, 0.7)));
    };
    const shown = new Spring({
      precision: 0.001,
      onUpdate: pose,
      onRest: () => {
        modal.hidden = !open;
      },
    });
    const pullX = new Spring({ onUpdate: pose });
    const pullY = new Spring({ onUpdate: pose });

    // Where the trigger sits, relative to the resting card.
    const aim = () => {
      card.style.translate = '';
      card.style.scale = '';
      const to = card.getBoundingClientRect();
      const from = trigger.getBoundingClientRect();
      source.x = from.left + from.width / 2 - to.left - to.width / 2;
      source.y = from.top + from.height / 2 - to.top - to.height / 2;
      source.scale = from.width / to.width;
      pose();
    };

    const setOpen = (value) => {
      open = value;
      modal.classList.toggle('is-closing', !value);
      triggers.forEach((button) => button.setAttribute('aria-expanded', String(value)));
    };

    const present = (button) => {
      trigger = button;
      modal.hidden = false;
      setOpen(true);
      aim();
      closeButton.focus({ preventScroll: true });
      shown.to(1, { damping: 0.84, response: 0.42 });
      pullX.to(0);
      pullY.to(0);
    };

    const dismiss = (velocity) => {
      if (!open) return;
      setOpen(false);
      aim();
      trigger.focus({ preventScroll: true });
      shown.to(0, { damping: 1, response: 0.36 });
      pullX.to(0, { damping: 1, response: 0.36, velocity: velocity ? velocity.x : 0 });
      pullY.to(0, { damping: 1, response: 0.36, velocity: velocity ? velocity.y : 0 });
    };

    triggers.forEach((button) => button.addEventListener('click', () => present(button)));
    closeButton.addEventListener('click', () => dismiss());
    modal.addEventListener('click', (event) => event.target === modal && dismiss());
    document.addEventListener('keydown', (event) => {
      if (!open) return;
      if (event.key === 'Escape') {
        dismiss();
      } else if (event.key === 'Tab') {
        event.preventDefault(); // the close button is the only control inside
        closeButton.focus();
      }
    });

    card.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || event.target.closest('button')) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moving: false, tracker: new VelocityTracker() };
      drag.tracker.add(event);
    });
    card.addEventListener('pointermove', (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      drag.tracker.add(event);
      if (!drag.moving) {
        if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 8) return;
        drag.moving = true;
        drag.x = event.clientX - pullX.value;
        drag.y = event.clientY - pullY.value;
        card.setPointerCapture(event.pointerId);
      }
      const velocity = drag.tracker.read(event);
      pullX.set(event.clientX - drag.x, velocity.x);
      pullY.set(event.clientY - drag.y, velocity.y);
    });
    const drop = (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      const { moving: dragged, tracker } = drag;
      drag = null;
      if (!dragged) return;
      const velocity = tracker.read(event);
      const landing = Math.hypot(pullX.value + project(velocity.x), pullY.value + project(velocity.y));
      if (landing > 130) {
        dismiss(velocity);
      } else {
        pullX.to(0, { velocity: velocity.x, damping: 0.8, response: 0.32 });
        pullY.to(0, { velocity: velocity.y, damping: 0.8, response: 0.32 });
      }
    };
    card.addEventListener('pointerup', drop);
    card.addEventListener('pointercancel', drop);
  }

  // --- Theme reveal: the new appearance spreads out from its button ------------
  function initTheme() {
    if (typeof setThemeSetting !== 'function') return;
    const apply = setThemeSetting;
    const darkSystem = window.matchMedia('(prefers-color-scheme: dark)');
    let button = null;
    let current = null;

    document.addEventListener(
      'click',
      (event) => {
        button = event.target.closest('#light-toggle, [data-theme-cycle]');
      },
      true
    );
    all('[data-theme-cycle]').forEach((el) => el.addEventListener('click', () => toggleThemeSetting()));

    // Navbar toggle, dock toggle and search palette all end up here.
    setThemeSetting = (setting) => {
      showToast(`Appearance: ${setting.charAt(0).toUpperCase()}${setting.slice(1)}`);
      const dark = setting === 'dark' || (setting === 'system' && darkSystem.matches);
      const changes = root.getAttribute('data-theme') !== (dark ? 'dark' : 'light');
      if (!changes || !document.startViewTransition || reducedMotion.matches) {
        apply(setting);
        return;
      }

      const box = button && button.getBoundingClientRect();
      const x = box ? box.left + box.width / 2 : window.innerWidth / 2;
      const y = box ? box.top + box.height / 2 : 0;
      // The mask is solid up to 80% of its radius; that part must reach the far corner.
      const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)) / 0.8;

      root.classList.add('theme-reveal');
      const reveal = document.startViewTransition(() => {
        apply(setting);
        root.classList.remove('transition'); // theme.js cross-fade, replaced by the reveal
      });
      current = reveal;
      reveal.ready.then(
        () =>
          root.animate(
            {
              maskSize: ['0px 0px', `${2 * radius}px ${2 * radius}px`],
              maskPosition: [`${x}px ${y}px`, `${x - radius}px ${y - radius}px`],
            },
            {
              duration: 720,
              easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
              fill: 'both',
              pseudoElement: '::view-transition-new(root)',
            }
          ),
        () => {}
      );
      reveal.finished.finally(() => {
        if (current === reveal) root.classList.remove('theme-reveal');
      });
    };
  }

  // --- Cards: light follows the pointer, the portrait tilts towards it ---------
  function initCards() {
    all('.bento-card').forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        if (!mayChase(event)) return;
        const box = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${(event.clientX - box.left).toFixed(1)}px`);
        card.style.setProperty('--my', `${(event.clientY - box.top).toFixed(1)}px`);
      });
    });

    const portrait = document.querySelector('.hero-portrait');
    if (portrait) {
      const MAX_TILT = 7; // degrees
      const photo = portrait.querySelector('.portrait');
      const chip = portrait.querySelector('.portrait-chip');
      const pose = () => {
        const x = tiltX.value;
        const y = tiltY.value;
        portrait.style.transform = x || y ? `perspective(900px) rotateX(${-y}deg) rotateY(${x}deg)` : '';
        // Depth: the photo lies behind the frame, the chip floats in front of it.
        photo.style.translate = `${-x}px ${-y}px`;
        if (chip) chip.style.translate = `${x * 1.4}px ${y * 1.4}px`;
      };
      const tiltX = new Spring({ damping: 0.8, response: 0.4, precision: 0.01, onUpdate: pose });
      const tiltY = new Spring({ damping: 0.8, response: 0.4, precision: 0.01, onUpdate: pose });
      portrait.addEventListener('pointermove', (event) => {
        if (!mayChase(event)) return;
        const box = portrait.getBoundingClientRect();
        tiltX.to(clamp((2 * (event.clientX - box.left)) / box.width - 1, -1, 1) * MAX_TILT);
        tiltY.to(clamp((2 * (event.clientY - box.top)) / box.height - 1, -1, 1) * MAX_TILT);
      });
      portrait.addEventListener('pointerleave', () => {
        tiltX.to(0);
        tiltY.to(0);
      });
    }

    // Research icons redraw themselves stroke by stroke, and always finish.
    all('.focus-card').forEach((card) => {
      const symbol = card.querySelector('.focus-symbol');
      if (!symbol) return;
      const last = symbol.lastElementChild;
      const redraw = () => symbol.classList.add('is-drawing');
      card.addEventListener('pointerenter', redraw);
      last.addEventListener('animationend', () => symbol.classList.remove('is-drawing'));
    });
  }

  // --- Numbers: digits roll into place the first time they are seen ------------
  function rollNumber(holder) {
    const el = holder.querySelector('a') || holder;
    const text = el.textContent.trim();
    if (!/^\d+$/.test(text)) return;

    const plain = document.createElement('span');
    plain.className = 'sr-only';
    plain.textContent = text;
    const roll = document.createElement('span');
    roll.className = 'number-roll';
    roll.setAttribute('aria-hidden', 'true');
    Array.from(text, Number).forEach((digit) => {
      const strip = document.createElement('span');
      strip.textContent = [3, 2, 1, 0].map((back) => (digit - back + 10) % 10).join('\n');
      const column = document.createElement('span');
      column.className = 'number-roll-digit';
      column.append(strip);
      roll.append(column);
    });
    roll.lastElementChild.addEventListener('animationend', () => {
      el.textContent = text;
    });
    el.replaceChildren(plain, roll);
  }

  // --- Reveals: blocks rise in once when they scroll into view -----------------
  function initReveals() {
    if (reducedMotion.matches || !('IntersectionObserver' in window)) return;
    const observe = (elements, options, onShow) => {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          observer.unobserve(entry.target);
          onShow(entry.target);
        });
      }, options);
      elements.forEach((el) => observer.observe(el));
    };

    // What is already on screen stays put. The tall top margin also counts blocks
    // that a jump (End key, anchor link) has skipped past.
    const blocks = all('.apple-reveal');
    blocks.forEach((el) => {
      if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('is-visible');
    });
    root.classList.add('js-reveal-ready');
    observe(blocks, { rootMargin: '99999px 0px -6% 0px' }, (el) => el.classList.add('is-visible'));

    const [navigation] = performance.getEntriesByType('navigation');
    if (!navigation || navigation.type !== 'back_forward') {
      observe(all('.metric-value, .pub-stat dd, .talk-kpi-value'), { threshold: 0.6 }, rollNumber);
    }
  }

  function init() {
    initCopyButtons();
    initScrollState();
    initNavbar();
    initDock();
    initSegmentedControls();
    initSheet();
    initTheme();
    initCards();
    initReveals();
  }

  if (document.readyState !== 'loading') {
    init();
  } else {
    document.addEventListener('DOMContentLoaded', init);
  }
})();
