const $ = (q) => document.querySelector(q);
let mx = 0,
  my = 0,
  hover = false,
  motion;
const headline = $('h1'),
  hero = $('.hero');
function fit() {
  for (const s of headline.children) {
    const len = [...s.children].reduce((sum, c) => sum + c.offsetWidth, 0);
    s.style.transformOrigin = '0 50%';
    s.style.transform = 'scaleX(' + s.clientWidth / Math.max(1, len) + ')';
  }
}
function letters() {
  for (const s of headline.children) {
    s.replaceChildren(
      ...s.textContent
        .toUpperCase()
        .split('')
        .map((v) => {
          const letter = document.createElement('span');
          letter.textContent = v;
          return letter;
        }),
    );
  }
  fit();
}
export function switchTitle(reduced, step) {
  letters();
  const flood = $('.flood');
  if (reduced) {
    hero.style.background = 'var(--bg)';
    return;
  }
  gsap.fromTo(
    flood,
    { clipPath: 'circle(0% at ' + (step > 0 ? '79%' : '21%') + ' 74%)' },
    {
      clipPath: 'circle(140% at 50% 50%)',
      duration: 0.88,
      ease: 'power2.inOut',
      overwrite: true,
      onComplete: () => (hero.style.background = getComputedStyle(flood).backgroundColor),
    },
  );
  gsap.fromTo(
    'h1 span span',
    { scaleY: 0.01, scaleX: 1.55, yPercent: step * 74, rotation: step * 23 },
    {
      rotation: 0,
      scaleY: 1,
      scaleX: 1,
      yPercent: 0,
      duration: 0.72,
      stagger: 0.042,
      ease: 'back.out(1.7)',
      overwrite: true,
    },
  );
  gsap.fromTo('.description', { y: 15 }, { y: 0, duration: 0.4, overwrite: true });
  gsap.fromTo(
    '.stamp',
    { rotation: -35, scale: 0.4 },
    { rotation: 0, scale: 1, duration: 0.85, ease: 'elastic.out(1,.48)', overwrite: true },
  );
}
export function animate(reduced) {
  letters();
  document.fonts.ready.then(fit);
  addEventListener('resize', fit);
  if (reduced) return;
  gsap.registerPlugin(ScrollTrigger);
  gsap.ticker.lagSmoothing(0);
  gsap.from('h1 span span', {
    yPercent: 16,
    rotation: 6,
    scaleY: 0.72,
    stagger: 0.028,
    duration: 0.63,
    ease: 'back.out(1.8)',
  });
  gsap.to('.tape div', { xPercent: -50, duration: 25, ease: 'none', repeat: -1 });
  gsap.to('.stamp svg', { rotation: 360, duration: 21, ease: 'none', repeat: -1 });
  gsap.to('.polaroid', {
    rotation: -8,
    scrollTrigger: { trigger: '#story', start: 'top bottom', end: 'bottom top', scrub: true },
  });
  gsap.from('.souvenir', {
    scale: 0.25,
    rotation: -75,
    ease: 'elastic.out(1,.55)',
    scrollTrigger: { trigger: '.polaroid', start: 'top 70%' },
    duration: 1,
  });
  gsap.from('#faq img', {
    y: 60,
    rotation: 8,
    ease: 'power3.out',
    scrollTrigger: { trigger: '#faq', start: 'top 78%' },
    duration: 1,
  });
  gsap.to('.description,.controls', {
    autoAlpha: 0,
    scrollTrigger: { trigger: hero, start: '22% top', end: '44% top', scrub: true },
  });
  gsap.to('.shadow,.spin,.stamp,.rays', {
    opacity: 0,
    scrollTrigger: { trigger: hero, start: 'top top', end: '32% top', scrub: true },
  });
  function settle() {
    motion = 0;
    for (const letter of headline.querySelectorAll('span span')) {
      const { x, y, width, height } = letter.getBoundingClientRect();
      const dx = x + width / 2 - mx,
        dy = y + height / 2 - my;
      const weight = hover ? Math.exp(-(dx * dx + dy * dy) / (0.018 * innerWidth ** 2)) : 0;
      gsap.to(letter, {
        yPercent: -8 * weight,
        scaleY: 1 + 0.18 * weight,
        scaleX: 1 - 0.06 * weight,
        rotation: -5 * weight,
        ease: 'power2.out',
        duration: hover ? 0.32 : 0.58,
        overwrite: 'auto',
      });
    }
  }
  hero.addEventListener('pointermove', (e) => {
    mx = e.clientX;
    my = e.clientY;
    hover = true;
    if (!motion) motion = requestAnimationFrame(settle);
  });
  hero.addEventListener('pointerleave', () => {
    hover = false;
    settle();
  });
}
