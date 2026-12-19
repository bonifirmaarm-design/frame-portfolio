// The stage spans the approach, ascent and map transition. Story, light and route transition
// all run against the same normalised scroll coordinate.
export function animate(root, reduced, fly) {
  const sel = (s) => root.querySelector(s),
    mast = sel('.mast'),
    caption = sel('.caption'),
    header = sel('header');
  const articles = [...root.querySelectorAll('article')],
    steps = [...root.querySelectorAll('.chronicle a')];
  const clamp = (t) => Math.max(0, Math.min(1, t));
  const fade = (el, t) => {
    el.style.opacity = t;
    el.style.visibility = t < 0.01 ? 'hidden' : 'visible';
  };
  function update(t) {
    const appear = (a, b) => (reduced ? Number(t > (a + b) / 2) : clamp((t - a) / (b - a)));
    const atlas = appear(0.84, 0.98),
      clock = appear(0.09, 0.17) - appear(0.78, 0.87);
    const exit = appear(0, 0.15);
    root.dataset.chapter = t < 0.115 ? 0 : t < 0.338 ? 1 : t < 0.555 ? 2 : 3;
    sel('.locator').inert = t < 0.91;
    fade(mast, 1 - exit);
    mast.style.transform = 'scale(' + (1 + exit * 0.51) + ')';
    fade(header, 1 - appear(0, 0.1));
    fade(caption, 1 - appear(0, 0.07));
    fade(sel('.shade'), 1 - appear(0.76, 0.94));
    fade(sel('.sheet'), appear(0.94, 0.997));
    fade(sel('.chronicle'), clock);
    sel('.veil').style.opacity = reduced ? 0 : Math.exp(-Math.pow((t - 0.468) * 14, 2)) * 0.74;
    root.style.setProperty('--hour', appear(0.02, 0.74));
    root.style.setProperty('--map', atlas);
    root.style.setProperty('--fade', appear(0.805, 0.954));
    articles.forEach((el, i) => {
      const [a, b] = [
        [0.095, 0.314],
        [0.336, 0.546],
        [0.588, 0.811],
      ][i];
      const amount = Math.min(appear(a, a + 0.071), 1 - appear(b - 0.05, b));
      fade(el, Math.max(0, amount));
      const text = el.firstElementChild;
      if (!reduced) {
        text.style.transform = 'translate3d(0,' + (a + b - 2 * t) * 16 + 'vh,0)';
        text.querySelector('h2').style.transform = 'scale(' + (1 + 0.08 * (1 - amount)) + ')';
      }
      steps[i].classList.toggle('now', amount > 0.3);
    });
    fly(t);
  }
  if (!(window.ScrollTrigger && window.gsap)) {
    const handler = () => update(clamp(scrollY / sel('#climbs').offsetTop));
    window.addEventListener('scroll', handler);
    handler();
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  gsap.ticker.lagSmoothing(0);
  if (!reduced) {
    gsap.from('h1', {
      duration: 1.16,
      yPercent: 22,
      clipPath: 'inset(0 0 100% 0)',
      ease: 'power3.out',
    });
    gsap.fromTo(
      '.emblem svg',
      { rotation: -24 },
      {
        rotation: 16,
        ease: 'none',
        scrollTrigger: { trigger: '#guides', start: 'top bottom', end: 'bottom top', scrub: true },
      },
    );
    gsap.from('.portrait', {
      clipPath: 'inset(7% 5% 0)',
      ease: 'none',
      scrollTrigger: { trigger: '#guides', start: 'top bottom', end: 'top 11%', scrub: true },
    });
    gsap.from('.journal h2', {
      rotate: -4,
      yPercent: 40,
      ease: 'none',
      scrollTrigger: { trigger: '.journal', start: 'top bottom', end: 'top 20%', scrub: true },
    });
  }
  const sync = (s) => update(s.progress);
  ScrollTrigger.create({
    trigger: root,
    start: 'top top',
    endTrigger: '#climbs',
    end: 'top top',
    onRefresh: sync,
    onUpdate: sync,
  });
}
