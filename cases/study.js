(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cover = document.querySelector('.cover');
  const views = [...cover.querySelectorAll('button[data-view]')];

  // Let visitors compare finishes, flavours or times of day before opening a project.
  for (const button of views) {
    button.addEventListener('click', () => {
      const index = button.dataset.view;
      if (cover.dataset.state === index) return;
      cover.dataset.state = index;
      for (const view of views) view.setAttribute('aria-pressed', view === button);
      const take = cover.querySelector('.juice .r' + index);
      if (take && !reduced.matches && take.animate) {
        take.animate(
          [
            { transform: 'translateY(8%) rotate(-12deg) scale(.9)' },
            { transform: 'rotate(2deg) scale(1.02)', offset: 0.7 },
            { transform: 'none' },
          ],
          { duration: 540, easing: 'cubic-bezier(.22,.62,.3,1)' },
        );
      }
    });
  }

  const loose = cover.querySelector('.drift');
  if (loose) {
    const move = (x, y) => {
      loose.style.setProperty('--mouse-x', x + 'px');
      loose.style.setProperty('--mouse-y', y + 'px');
    };
    cover.addEventListener(
      'pointermove',
      (ev) => {
        if (reduced.matches || ev.pointerType !== 'mouse') return;
        const rect = cover.getBoundingClientRect();
        move(
          (ev.clientX - rect.width * 0.5) * 0.034,
          (ev.clientY - rect.top - rect.height * 0.5) * 0.04,
        );
      },
      { passive: true },
    );
    cover.addEventListener('pointerleave', () => move(0, 0));
    reduced.addEventListener('change', () => move(0, 0));
  }

  // The range itself remains native, so Home / End, arrows and touch work out of the box.
  const range = document.querySelector('.compare input');
  const surface = range.closest('.compare');
  const modes = [...document.querySelectorAll('[data-value]')];
  let split = Number(range.value);
  const draw = () => {
    const value = Number(range.value);
    const ru = document.documentElement.lang === 'ru';
    const note = ru
      ? 'Каркас ' + value + ' %, материалы ' + (100 - value) + ' %'
      : 'Wireframe ' + value + '%, materials ' + (100 - value) + '%';
    range.setAttribute('aria-valuetext', note);
    if (value > 0 && value < 100) split = value;
    surface.style.setProperty('--pct', value + '%');
    for (const button of modes)
      button.setAttribute('aria-pressed', button.dataset.value === range.value);
  };
  range.addEventListener('input', draw);
  for (const button of modes) {
    button.addEventListener('click', () => {
      range.value = range.value === button.dataset.value ? split : button.dataset.value;
      draw();
    });
  }
  window.addEventListener('frame:language', draw);
  draw();

  // Play the silent recording once, only while visible. Native controls are always available.
  const player = document.querySelector('video');
  const chapters = [...document.querySelectorAll('button[data-seek]')];
  let seekTo = null;
  let startOnce = true;
  let resume = false;
  function play() {
    startOnce = false;
    const pending = player.play();
    if (pending) pending.catch(() => {});
  }
  // Pared-down development servers sometimes omit support for HTTP byte ranges.
  // Cache a local copy only when a requested chapter is outside the seekable window.
  let buffering = false;
  let localClip = '';
  async function bufferedSeek() {
    if (buffering) return;
    buffering = true;
    try {
      const file = await fetch(player.currentSrc, { cache: 'force-cache' });
      if (!file.ok) throw new Error(String(file.status));
      localClip = URL.createObjectURL(await file.blob());
      player.src = localClip;
      play();
    } catch {
      const part = seekTo;
      seekTo = null;
      if (part !== null) player.currentTime = player.duration * part;
    } finally {
      buffering = false;
    }
  }
  window.addEventListener('pagehide', (event) => {
    if (localClip && !event.persisted) URL.revokeObjectURL(localClip);
  });
  function seek() {
    if (seekTo === null || !Number.isFinite(player.duration)) return;
    const requested = player.duration * seekTo;
    const available = player.seekable;
    if (
      requested > 0 &&
      !localClip &&
      /^https?:/.test(player.currentSrc) &&
      (!available.length || available.end(available.length - 1) < requested)
    ) {
      bufferedSeek();
      return;
    }
    player.currentTime = requested;
    seekTo = null;
  }
  function highlight() {
    const part = player.currentTime / player.duration || 0;
    const index = chapters.filter((c) => Number(c.dataset.seek) <= part + 0.001).length - 1;
    chapters.forEach((c, i) => {
      if (i === index) c.setAttribute('aria-current', 'true');
      else c.removeAttribute('aria-current');
    });
  }
  for (const cue of chapters) {
    cue.addEventListener('click', () => {
      seekTo = Number(cue.dataset.seek);
      seek();
      play();
    });
  }
  player.addEventListener('loadedmetadata', seek);
  player.addEventListener('timeupdate', highlight);
  player.addEventListener('playing', () => {
    startOnce = false;
  });
  highlight();

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!reduced.matches && (resume || (startOnce && !navigator.connection?.saveData))) play();
          resume = false;
        } else if (!player.paused && !document.fullscreenElement) {
          resume = true;
          player.pause();
        }
      },
      { threshold: 0.18 },
    ).observe(player);
    reduced.addEventListener('change', () => {
      if (reduced.matches) player.pause();
    });
    // Animate only when content enters view, leaving a fully readable page without JS.
    const arrival = new IntersectionObserver((entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          const node = entry.target;
          arrival.unobserve(node);
          if (!reduced.matches && node.animate) {
            const image = node.matches('.board img');
            node.animate(
              image
                ? [{ transform: 'scale(1.09)' }, { transform: 'scale(1)' }]
                : [
                    { opacity: 0.4, transform: 'translateY(24px)' },
                    { opacity: 1, transform: 'none' },
                  ],
              { duration: image ? 1250 : 720, easing: 'cubic-bezier(.17,.69,.32,1)' },
            );
          }
        }
    });
    document
      .querySelectorAll(
        '.lead,.argument>div,.board img,.aside,.lettering,.slate,.technique,.hardware-notes,.tablet,.phone,.try,.next-copy',
      )
      .forEach((el) => arrival.observe(el));
  }
})();
