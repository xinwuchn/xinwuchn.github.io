// =============================================================================
// Phonon lattice: the living honeycomb sheet behind the homepage hero.
//
// Every atom is a mass tied to its three neighbours by springs, the textbook
// harmonic lattice. Hovering lifts the sheet, pressing dents it, and letting go
// sends a ripple out atom by atom: hot at the front, cooling as it spreads.
// The loop sleeps once the sheet is still, so an idle page costs nothing.
// =============================================================================

(function () {
  const canvas = document.querySelector('.hero-lattice');
  if (!canvas || !window.AppleMotion) return;

  const { clamp, mix, reducedMotion } = window.AppleMotion;
  const card = canvas.parentElement;
  const ctx = canvas.getContext('2d');

  // --- Physics: unit masses, lengths in px, time in seconds ------------------
  const BOND = 22; // distance between neighbours
  const STIFFNESS = 560; // neighbour springs; sets how fast ripples travel
  const TETHER = 16; // pull of each atom back to its own site
  const FRICTION = 2.2; // how quickly ripples die out
  const STEP = 1 / 120; // fixed time step keeps the simulation stable
  const HOVER = 3600; // pointer force while hovering (towards the viewer)
  const PRESS = -7600; // pointer force while pressing (into the sheet)
  const REACH = 36; // radius of the pointer force

  // --- Camera: the sheet lies flat and is seen at an angle -------------------
  const TILT = 0.52; // 1 looks straight down, 0 looks edge-on
  const RISE = Math.sqrt(1 - TILT * TILT); // how much a bump shows on screen
  const FOCAL = 820;
  const SPIN = -0.2; // rotation of the honeycomb in its own plane

  // --- Colour: atoms glow along a plasma-like ramp as they heat up -----------
  const LEVELS = 14;
  const RAMPS = {
    light: { cold: [0, 102, 204], alpha: [0.2, 0.95], atom: 0.24 },
    dark: { cold: [100, 181, 255], alpha: [0.22, 1], atom: 0.3 },
  };
  const HEAT = [
    [88, 86, 214],
    [255, 45, 85],
    [255, 149, 0],
  ];

  let width = 0;
  let height = 0;
  let count = 0;
  let bonds = [];
  let X, Y, near, baseX, baseY, zoom, ripple, z, v, heat;
  let shades = [];

  // --- Build the sheet for the current card size -----------------------------
  function project(px, py) {
    const scale = FOCAL / (FOCAL - py * RISE);
    return { x: centre.x + px * scale, y: centre.y + py * TILT * scale, scale };
  }

  // Screen point back to the sheet plane.
  function unproject(sx, sy) {
    const dy = sy - centre.y;
    const py = (dy * FOCAL) / (TILT * FOCAL + dy * RISE);
    return { x: ((sx - centre.x) * (FOCAL - py * RISE)) / FOCAL, y: py };
  }

  const centre = { x: 0, y: 0 };

  function build() {
    const box = card.getBoundingClientRect();
    width = Math.round(box.width);
    height = Math.round(box.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    centre.x = width * 0.74;
    centre.y = Math.min(height * 0.3, 130);

    // Honeycomb sites from a rectangular cell of four atoms.
    const cellW = Math.sqrt(3) * BOND;
    const cellH = 3 * BOND;
    const cell = [
      [0, 0],
      [cellW / 2, BOND / 2],
      [cellW / 2, BOND * 1.5],
      [0, BOND * 2],
    ];
    const cos = Math.cos(SPIN);
    const sin = Math.sin(SPIN);
    const sites = [];
    const spanX = Math.ceil(width / cellW) + 4;
    const spanY = Math.ceil((height * 2) / cellH) + 4;
    for (let col = -spanX; col <= spanX; col++) {
      for (let row = -spanY; row <= spanY; row++) {
        cell.forEach(([ox, oy]) => {
          const gx = col * cellW + ox;
          const gy = row * cellH + oy;
          const px = gx * cos - gy * sin;
          const py = gx * sin + gy * cos;
          if (py * RISE > FOCAL * 0.6) return;
          const at = project(px, py);
          if (at.x < -40 || at.x > width + 40 || at.y < -60 || at.y > height * 0.78) return;
          sites.push({ px, py, at });
        });
      }
    }

    count = sites.length;
    X = new Float32Array(count);
    Y = new Float32Array(count);
    baseX = new Float32Array(count);
    baseY = new Float32Array(count);
    zoom = new Float32Array(count);
    ripple = new Float32Array(count);
    z = new Float32Array(count);
    v = new Float32Array(count);
    heat = new Float32Array(count);
    near = new Int16Array(count * 3).fill(-1);
    sites.forEach((site, i) => {
      X[i] = site.px;
      Y[i] = site.py;
      baseX[i] = site.at.x;
      baseY[i] = site.at.y;
      zoom[i] = site.at.scale;
      // Free-standing 2D sheets are never perfectly flat; nor is this one.
      ripple[i] = 5 * Math.sin(site.px / 58 + 0.6) * Math.cos(site.py / 71) + 2.5 * Math.sin((site.px + site.py) / 37);
    });

    bonds = [];
    const limit = (BOND * 1.1) ** 2;
    const used = new Uint8Array(count);
    for (let i = 0; i < count; i++) {
      for (let j = i + 1; j < count; j++) {
        const dx = X[i] - X[j];
        const dy = Y[i] - Y[j];
        if (dx * dx + dy * dy > limit) continue;
        bonds.push([i, j]);
        near[i * 3 + used[i]++] = j;
        near[j * 3 + used[j]++] = i;
      }
    }
  }

  function readTheme() {
    const ramp = RAMPS[document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'];
    const stops = [ramp.cold, ...HEAT];
    shades = Array.from({ length: LEVELS }, (_, level) => {
      const t = level / (LEVELS - 1);
      const at = t * (stops.length - 1);
      const from = stops[Math.floor(at)];
      const to = stops[Math.min(Math.floor(at) + 1, stops.length - 1)];
      const rgb = from.map((channel, k) => Math.round(mix(channel, to[k], at % 1)));
      const alpha = mix(ramp.alpha[0], ramp.alpha[1], t);
      return {
        bond: `rgba(${rgb}, ${alpha.toFixed(3)})`,
        atom: `rgba(${rgb}, ${Math.min(alpha + ramp.atom, 1).toFixed(3)})`,
      };
    });
  }

  // --- Simulation ------------------------------------------------------------
  const probe = { x: 0, y: 0, force: 0, target: 0 };

  function advance() {
    probe.force += (probe.target - probe.force) * 0.16;
    const reach = 2 * REACH * REACH;
    for (let i = 0; i < count; i++) {
      let pull = -TETHER * z[i] - FRICTION * v[i];
      for (let k = i * 3; k < i * 3 + 3; k++) {
        if (near[k] >= 0) pull += STIFFNESS * (z[near[k]] - z[i]);
      }
      if (probe.force) {
        const dx = X[i] - probe.x;
        const dy = Y[i] - probe.y;
        const r2 = dx * dx + dy * dy;
        if (r2 < reach * 5) pull += probe.force * Math.exp(-r2 / reach);
      }
      v[i] += pull * STEP;
    }
    let busy = Math.abs(probe.target - probe.force) > 4;
    for (let i = 0; i < count; i++) {
      z[i] = clamp(z[i] + v[i] * STEP, -64, 64);
      const speed = Math.min(Math.abs(v[i]) / 210, 1);
      heat[i] = Math.max(heat[i] * 0.982, speed);
      if (speed > 0.008 || heat[i] > 0.02) busy = true;
    }
    return busy;
  }

  // A sudden tap on the sheet, in sheet coordinates.
  function strike(x, y, speed) {
    for (let i = 0; i < count; i++) {
      const r2 = (X[i] - x) ** 2 + (Y[i] - y) ** 2;
      v[i] += speed * Math.exp(-r2 / (2 * REACH * REACH));
    }
  }

  // --- Drawing: one path per colour level ------------------------------------
  function draw() {
    const bondPaths = Array.from({ length: LEVELS }, () => new Path2D());
    const atomPaths = Array.from({ length: LEVELS }, () => new Path2D());
    const levelOf = (t) => Math.min(Math.floor(t * LEVELS), LEVELS - 1);
    const screenY = (i) => baseY[i] - (ripple[i] + z[i]) * RISE * zoom[i];

    bonds.forEach(([i, j]) => {
      const path = bondPaths[levelOf((heat[i] + heat[j]) / 2)];
      path.moveTo(baseX[i], screenY(i));
      path.lineTo(baseX[j], screenY(j));
    });
    for (let i = 0; i < count; i++) {
      const path = atomPaths[levelOf(heat[i])];
      const radius = (1.5 + heat[i] * 1.1) * zoom[i];
      const y = screenY(i);
      path.moveTo(baseX[i] + radius, y);
      path.arc(baseX[i], y, radius, 0, Math.PI * 2);
    }

    ctx.clearRect(0, 0, width, height);
    ctx.lineWidth = 1;
    shades.forEach((shade, level) => {
      ctx.strokeStyle = shade.bond;
      ctx.stroke(bondPaths[level]);
    });
    shades.forEach((shade, level) => {
      ctx.fillStyle = shade.atom;
      ctx.fill(atomPaths[level]);
    });
  }

  // --- Loop: runs only while the sheet moves and is on screen ----------------
  let frame = 0;
  let lastTime = 0;
  let debt = 0;
  let onScreen = true;

  function tick(now) {
    debt += lastTime ? Math.min((now - lastTime) / 1000, 0.05) : STEP;
    lastTime = now;
    let busy = true;
    while (debt >= STEP) {
      busy = advance();
      debt -= STEP;
    }
    draw();
    frame = busy && onScreen ? requestAnimationFrame(tick) : 0;
    if (!frame) lastTime = 0;
  }

  function wake() {
    if (!frame && onScreen && !reducedMotion.matches) frame = requestAnimationFrame(tick);
  }

  // --- Pointer ---------------------------------------------------------------
  function aim(event) {
    const box = card.getBoundingClientRect();
    const at = unproject(event.clientX - box.left, event.clientY - box.top);
    probe.x = at.x;
    probe.y = at.y;
  }

  function push(force) {
    probe.target = force;
    wake();
  }

  const restForce = (event) => (event.pointerType === 'mouse' ? HOVER : 0);

  card.addEventListener('pointermove', (event) => {
    aim(event);
    push(event.buttons ? probe.target : restForce(event));
  });
  card.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || event.target.closest('a, button')) return;
    aim(event);
    push(PRESS);
  });
  card.addEventListener('pointerup', (event) => push(restForce(event)));
  card.addEventListener('pointercancel', () => push(0));
  card.addEventListener('pointerleave', () => push(0));

  // --- Start -----------------------------------------------------------------
  function reset() {
    build();
    draw();
  }

  readTheme();
  reset();
  new ResizeObserver(() => {
    if (Math.round(card.clientWidth) !== width || Math.round(card.clientHeight) !== height) reset();
  }).observe(card);
  new MutationObserver(() => {
    readTheme();
    draw();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    wake();
  }).observe(card);

  // One ripple on arrival shows that the sheet is alive.
  window.setTimeout(() => {
    const at = unproject(width * 0.86, height * 0.2);
    strike(at.x, at.y, -620);
    wake();
  }, 450);
})();
