(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (selector) => document.querySelector(selector);
  const items = (selector) => Array.from(document.querySelectorAll(selector));

  function entrance(element) {
    if (reduced.matches || !element.animate) return;
    element.animate(
      [
        { opacity: 0.3, transform: 'translateY(12px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 360, easing: 'cubic-bezier(.15,.7,.2,1)' },
    );
  }

  function directionKeys(event, i, count, cols = 1) {
    const keys = {
      ArrowRight: i + 1,
      ArrowLeft: i - 1,
      ArrowDown: i + cols,
      ArrowUp: i - cols,
      Home: 0,
      End: count - 1,
    };
    if (!Object.hasOwn(keys, event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    return (keys[event.key] + count) % count;
  }

  function services() {
    const index = $('.s-index');
    const listing = $('.s-choices');
    const buttons = items('.s-option');
    const panes = items('.s-pane');
    const narrow = matchMedia('(max-width:840px)');
    const fromURL = () => panes.findIndex((pane) => '#' + pane.id === location.hash);
    let active = Math.max(0, fromURL());

    index.classList.add('s-interactive');

    // Keep a single copy of each service. Compact layouts place it just below its trigger.
    function show(i, userAction = false) {
      active = i;
      const compact = narrow.matches;
      const current = buttons[i];
      const panel = panes[i];
      listing.setAttribute('role', compact ? 'group' : 'tablist');
      if (compact) listing.removeAttribute('aria-orientation');
      else listing.setAttribute('aria-orientation', 'vertical');
      buttons.forEach((button, j) => {
        const pane = panes[j];
        const selected = j === i;
        button.setAttribute('role', compact ? 'button' : 'tab');
        button.tabIndex = compact || selected ? 0 : -1;
        button.setAttribute('aria-controls', pane.id);
        button.removeAttribute(compact ? 'aria-selected' : 'aria-expanded');
        button.setAttribute(compact ? 'aria-expanded' : 'aria-selected', selected);

        pane.setAttribute('role', compact ? 'region' : 'tabpanel');
        pane.setAttribute('aria-labelledby', button.id);
        pane.hidden = !selected;
        if (compact && selected) {
          if (button.nextElementSibling !== pane) button.after(pane);
        } else if (pane.parentElement === listing) $('.s-panes').append(pane);
      });
      if (!userAction) return;
      try {
        history.replaceState(history.state, '', panel ? '#' + panel.id : location.pathname + location.search);
      } catch {}
      if (!panel) return;
      entrance(panel);
      if (compact) {
        const top = current.getBoundingClientRect().top;
        if (top < 0 || top > 60)
          current.scrollIntoView({
            block: 'start',
            behavior: reduced.matches || top < 0 ? 'instant' : 'smooth',
          });
      } else {
        const rect = panel.getBoundingClientRect();
        if (rect.top < -5 || rect.top > innerHeight * 0.55)
          index.scrollIntoView({ block: 'start', behavior: reduced.matches ? 'instant' : 'smooth' });
      }
    }

    buttons.forEach((button, i) => {
      button.addEventListener('click', (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        if (active !== i) show(i, true);
        else if (narrow.matches) show(-1, true);
      });
      button.addEventListener('keydown', (event) => {
        if (event.key === ' ') {
          event.preventDefault();
          button.click();
        }
        const next = directionKeys(event, i, buttons.length);
        if (next === undefined) return;
        show(next, true);
        buttons[next].focus({ preventScroll: true });
      });
    });

    narrow.addEventListener('change', () => show(Math.max(0, active)));
    function navigate() {
      const i = fromURL();
      if (i < 0) return;
      show(i);
      requestAnimationFrame(() => (narrow.matches ? buttons[i] : index).scrollIntoView());
    }
    window.addEventListener('hashchange', navigate);
    show(active);
    if (fromURL() >= 0) navigate();
  }

  function profile() {
    const config = window.FRAME_PROFILE || {};
    const line = [config.name, config.location].filter(Boolean).join(' · ');
    if (line) {
      $('#s-person').textContent = line;
      $('#s-person').hidden = false;
    }
    if (!config.photo) return;
    const image = new Image();
    image.alt = config.name || '';
    image.addEventListener(
      'load',
      () => {
        $('.s-photo img').replaceWith(image);
        $('.s-photo figcaption').hidden = true;
      },
      { once: true },
    );
    image.src = config.photo;
  }

  // A set of solid, bevelled frames. Different distributions illustrate each project stage.
  // Projecting the meshes into a 2D context keeps this small study usable without WebGL.
  function sculpture(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};
    const { sin, cos, PI } = Math;
    const count = 15;
    function arrangement(step) {
      return Array.from({ length: count }, (_, i) => {
        const t = (2 * i) / (count - 1) - 1;
        // centre, three rotations, half-width and half-height
        switch (step) {
          case 0:
            return [t * 1.25, 0, -t * 0.47, 0.11, t * 0.54 - 0.82, -0.14 * t, 0.92, 0.79];
          case 1:
            return [t * 0.44, t * 0.52, -t * 0.84, -0.9, 0.45, 0.44, 0.94, 0.71];
          case 2:
            return [t * 1.2, 0.26 * sin(PI * t), -0.45 * t, 0.15, -1.05, 1.3 * t, 0.72, 0.72];
          case 3:
            return [1.32 * ((i % 3) - 1), 0.68 * (Math.floor(i / 3) - 2), 0, -0.55, 0.38, -0.1, 0.55, 0.26];
          case 4:
            return [t * 1.16, t * 0.3, -t * 0.9, -0.35, -0.67, 0, 0.81, 0.82];
          case 5:
            return [t * 0.61, 0, t, 0.14, 0.72, 0.1, 1 + 0.52 * t, 0.7 + 0.14 * t];
          case 6:
            return [-t * 0.7, -t * 0.41, -t * 1.14, 0.29, 0.45, -0.18, 0.82 - 0.38 * t, 0.72 - 0.32 * t];
          default:
            return [
              0.95 * sin(PI * t),
              0.05 * sin(PI * t * 2),
              0.95 * cos(PI * t),
              -0.65,
              PI * t + PI / 2,
              0,
              0.43,
              0.45,
            ];
        }
      });
    }

    let current = arrangement(0),
      source = current,
      target = current;
    let start = 0,
      angleX = 0,
      angleY = 0,
      goalX = 0,
      goalY = 0,
      queued = 0;
    function paint() {
      const w = canvas.width,
        h = canvas.height;
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);
      const points = [];
      const frames = current
        .map(([cx, cy, cz, ax, ay, az, width, height], i) => {
          function project(x, y, z) {
            const X = x * cos(az) - y * sin(az),
              Y = y * cos(az) + x * sin(az);
            const A = X * cos(ay) + z * sin(ay),
              B = z * cos(ay) - X * sin(ay);
            const u = cx + A,
              v = cy + Y * cos(ax) - B * sin(ax),
              j = cz + B * cos(ax) + Y * sin(ax);
            const mx = u * cos(angleY) + j * sin(angleY),
              mz = j * cos(angleY) - u * sin(angleY);
            const my = v * cos(angleX) - mz * sin(angleX),
              depth = mz * cos(angleX) + v * sin(angleX);
            const k = 7 / (7 - depth);
            return [mx * k, my * k, depth];
          }
          const loops = [];
          for (const [offset, z] of [
            [0, -0.031],
            [0.085, -0.031],
            [0.085, 0.031],
            [0, 0.031],
          ]) {
            const a = width - offset,
              b = height - offset;
            const ring = [
              [-a, -b],
              [a, -b],
              [a, b],
              [-a, b],
            ].map(([x, y]) => project(x, y, z));
            loops.push(ring);
            points.push(...ring);
          }
          const faces = [];
          for (let r = 0; r < 4; r++) {
            const near = loops[r],
              far = loops[(r + 1) % 4];
            for (let side = 0; side < 4; side++) {
              const next = (side + 1) % 4;
              const verts = [near[side], near[next], far[next], far[side]];
              const depth = verts.reduce((n, p) => n + p[2], 0) * 0.25;
              faces.push({ verts, depth, r, side });
            }
          }
          return {
            depth: project(0, 0, 0)[2],
            faces: faces.sort((a, b) => a.depth - b.depth),
            accent: i === Math.floor(count * 0.33),
          };
        })
        .sort((a, b) => a.depth - b.depth);

      const xx = points.map((p) => p[0]),
        yy = points.map((p) => p[1]);
      const xmin = Math.min(...xx),
        xmax = Math.max(...xx),
        ymin = Math.min(...yy),
        ymax = Math.max(...yy);
      const scale = Math.min((w * 0.87) / (xmax - xmin), (h * 0.89) / (ymax - ymin));
      ctx.save();
      ctx.translate(w / 2 - ((xmax + xmin) * scale) / 2, h / 2 - ((ymax + ymin) * scale) / 2);
      ctx.scale(scale, scale);
      ctx.lineWidth = Math.max(0.002, 1 / scale);
      ctx.lineJoin = 'round';
      frames.forEach(({ faces, accent, depth }) => {
        const gleam = ctx.createLinearGradient(-1 + depth * 0.23, -1, 1 + depth * 0.23, 0.94);
        const stops = accent
          ? ['#ffb295', '#ff582f', '#b92709', '#ff8061', '#ff4822', '#c32e0c']
          : ['#989a9c', '#fafbf5', '#6a6b6f', '#ecece9', '#89898a', '#fbfbf6'];
        [0.04, 0.32, 0.49, 0.59, 0.78, 1].forEach((position, i) => gleam.addColorStop(position, stops[i]));
        faces.forEach(({ verts, r, side }) => {
          ctx.beginPath();
          verts.forEach(([x, y]) => ctx.lineTo(x, y));
          ctx.closePath();
          ctx.fillStyle =
            r % 2 === 0
              ? gleam
              : accent
                ? ['#ff9b73', '#9a220c', '#cc2e08', '#ff6f49'][side]
                : ['#fafafa', '#434749', '#626365', '#a6a7a5'][side];
          ctx.fill();
          ctx.strokeStyle = r % 2 === 0 ? 'rgba(255,255,255,.39)' : 'rgba(20,21,22,.55)';
          ctx.stroke();
        });
      });
      ctx.restore();
    }

    function tick(now) {
      queued = 0;
      const fraction = reduced.matches ? 1 : Math.max(0, Math.min(1, (now - start) / 820));
      const blend = fraction * fraction * (3 - 2 * fraction);
      current = target.map((state, i) => state.map((n, j) => n * blend + source[i][j] * (1 - blend)));
      angleX += (goalX - angleX) * 0.12;
      angleY += (goalY - angleY) * 0.12;
      paint();
      if (fraction < 1 || Math.abs(goalX - angleX) + Math.abs(goalY - angleY) > 0.001) queue();
    }
    function queue() {
      if (!queued) queued = requestAnimationFrame(tick);
    }
    function resize() {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      queue();
    }
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
    else window.addEventListener('resize', resize);
    resize();
    canvas.addEventListener('pointermove', (ev) => {
      if (ev.pointerType !== 'mouse' || reduced.matches) return;
      goalX = (ev.offsetY / canvas.clientHeight - 0.5) * 0.8;
      goalY = (ev.offsetX / canvas.clientWidth - 0.5) * 0.92;
      queue();
    });
    canvas.addEventListener('pointerleave', () => {
      goalX = goalY = 0;
      queue();
    });
    return (step) => {
      source = current;
      target = arrangement(step);
      start = performance.now();
      queue();
    };
  }

  function process() {
    $('.p-wrap').classList.add('p-interactive');
    const steps = items('.p-timeline button');
    const articles = items('.p-steps article');
    const canvas = $('#p-canvas');
    const updateSculpture = sculpture(canvas);
    let active = 0;
    function show(index) {
      const next = (index + steps.length) % steps.length;
      steps.forEach((step, i) => {
        step.setAttribute('aria-pressed', i === next);
        articles[i].hidden = i !== next;
      });
      if (next !== active) {
        entrance(articles[next]);
        updateSculpture(next);
      }
      active = next;
    }
    steps.forEach((step, i) => {
      step.addEventListener('click', () => show(i));
      step.addEventListener('keydown', (event) => {
        const next = directionKeys(event, i, steps.length, matchMedia('(max-width:1080px)').matches ? 4 : 1);
        if (next === undefined) return;
        show(next);
        steps[next].focus();
      });
    });
    $('.p-back').addEventListener('click', () => show(active - 1));
    $('.p-next').addEventListener('click', () => show(active + 1));
    let swipeStart;
    canvas.addEventListener('pointerdown', (event) => {
      swipeStart = event.clientX;
    });
    canvas.addEventListener('pointercancel', () => {
      swipeStart = undefined;
    });
    canvas.addEventListener('pointerup', (event) => {
      const distance = event.clientX - swipeStart;
      if (Math.abs(distance) > 45) show(active + Math.sign(-distance));
      swipeStart = undefined;
    });
    show(0);
  }

  if ($('.s-index')) services();
  if ($('.s-profile')) {
    profile();
    process();
  }
})();
