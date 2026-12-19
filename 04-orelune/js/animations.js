export function animate(model, reduce) {
  const { gsap, ScrollTrigger } = window;
  if (!gsap || !ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  gsap.ticker.lagSmoothing(0);
  const frame = document.querySelector('.frame'),
    exhibit = document.querySelector('.exhibit');
  const sequence = gsap.timeline({
    scrollTrigger: {
      trigger: exhibit,
      start: 0,
      end: () => exhibit.offsetHeight - frame.offsetHeight,
      scrub: true,
    },
  });
  if (model) {
    sequence.fromTo(
      model.motion,
      { progress: 0 },
      { progress: 1, duration: 1, ease: 'none', onUpdate: model.invalidate },
      0,
    );
  }
  sequence.fromTo('.hero', { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.122, ease: 'power1.out' }, 0.015);
  sequence.fromTo('.macro-caption', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.088 }, 0.327);
  sequence.to('.macro-caption', { autoAlpha: 0, duration: 0.072 }, 0.667);
  sequence.fromTo(
    '.display',
    { '--caption': 0 },
    { '--caption': 1, duration: 0.094, yoyo: true, repeat: 1, repeatDelay: 0.28 },
    0.308,
  );
  if (reduce) {
    sequence.fromTo('.portrait', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.039 }, 0.818);
  } else {
    // A diagonal atelier shutter follows the line of the gold, revealing a close
    // crop of the worn ring. Keep the two sets of diamonds visually separate.
    sequence.fromTo(
      '.portrait',
      { visibility: 'hidden', clipPath: 'polygon(-60% 0%, -60% 100%, -60% 100%, 0% 0%)' },
      {
        visibility: 'visible',
        clipPath: 'polygon(-60% 0%, -60% 100%, 102% 100%, 162% 0%)',
        duration: 0.14,
        ease: 'power1.inOut',
      },
      0.735,
    );
  }
  sequence.fromTo(
    '.note',
    { autoAlpha: 0, yPercent: reduce ? 0 : 12 },
    { autoAlpha: 1, yPercent: 0, duration: 0.082 },
    0.918,
  );
  sequence.fromTo('.portrait figcaption', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.035 }, 0.965);
  sequence.fromTo('.display', { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.016 }, 0.88);
  if (!reduce) {
    sequence.fromTo('.set', { scale: 1 }, { scale: 1.32, duration: 0.59, ease: 'power1.inOut' }, 0);
    if (!model)
      sequence.to('.still', { scale: 3.14, left: '50%', duration: 0.49, ease: 'power1.inOut' }, 0.11);
    const portrait = matchMedia('(max-width:840px) and (min-height:700px),(max-width:840px) and (orientation:portrait),(max-aspect-ratio:9/10)');
    sequence.fromTo(
      '.portrait figure',
      {
        scale: 2.24,
        xPercent: () => (portrait.matches ? 0 : 40),
        yPercent: () => (portrait.matches ? 30 : 0),
      },
      { scale: 1, xPercent: 0, yPercent: 0, duration: 0.217, ease: 'power2.inOut' },
      0.783,
    );
    sequence.fromTo(
      '.portrait img',
      { scale: 2.52 },
      { scale: 1, duration: 0.226, ease: 'power1.out' },
      0.774,
    );
    gsap.from('.maker img', {
      scrollTrigger: { trigger: '#atelier', start: 'top 84%', end: 'top 4%', scrub: true },
      clipPath: 'inset(0 0 70% 0)',
    });
    gsap.from('.tools', {
      scrollTrigger: { trigger: '.tools', start: 'top bottom', end: 'top 35%', scrub: true },
      yPercent: 8,
    });
    for (const el of document.querySelectorAll('.options h2,#services h2,.invite h2')) {
      ScrollTrigger.create({
        trigger: el,
        start: 'top 95%',
        once: true,
        onEnter: () => el.classList.add('rise'),
      });
    }
  }
  document.fonts.ready.then(() => ScrollTrigger.refresh());
}
