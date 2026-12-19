export function choreography(getScene) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stage = document.querySelector('.viewport');

  const pins = stage.querySelector('.pins');
  const aperture = stage.querySelector('.aperture');
  const pass = stage.querySelector('.pass');
  const platform = document.querySelector('.platform-stage');
  const survey = document.querySelector('.survey');
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const ease = (a, b, x) => {
    const u = clamp((x - a) / (b - a));
    return u * u * (3 - 2 * u);
  };
  function scrub() {
    const t = Math.max(0, -stage.parentElement.getBoundingClientRect().top / stage.offsetHeight);
    stage.parentElement.style.setProperty('--departure', ease(0.01, 0.48, t));
    stage.style.setProperty('--tracking', ease(0.12, 1.12, t));
    const labels = ease(0.73, 1.06, t) * (1 - ease(1.63, 1.95, t));
    const surveyOpacity = ease(3.018, 3.319, t);
    stage.parentElement.style.setProperty('--labels', labels);
    stage.parentElement.style.setProperty('--survey-ui', surveyOpacity);
    platform.classList.toggle('faded', !labels);
    survey.classList.toggle('faded', !surveyOpacity);
    const show = t > 0.72 && t < 1.88 && !document.body.classList.contains('no-gl');
    pins.inert = !show;
    pins.style.opacity = show ? ease(0.72, 1.03, t) * (1 - ease(1.63, 1.88, t)) : 0;
    aperture.style.opacity = ease(2.46, 2.805, t);
    if (t >= 3.075) aperture.style.clipPath = 'none';
    else if (!getScene()) aperture.style.clipPath = 'circle(' + ease(2.36, 3.23, t) * 75 + '% at center)';
    pass.style.opacity = ease(1.94, 2.19, t) * (1 - ease(2.61, 2.81, t));
    stage.querySelector('canvas').style.pointerEvents = t > 2.12 ? 'none' : 'auto';
    getScene()?.scroll(t);
  }
  window.addEventListener('scroll', scrub, { passive: true });
  window.addEventListener('resize', scrub);
  scrub();
  if (window.gsap && window.ScrollTrigger && !reduced.matches) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.ticker.lagSmoothing(0);
    gsap.from('h1', { duration: 1.28, letterSpacing: '-.029em', ease: 'power3.out', y: 18 });
    gsap.utils.toArray('.block figure').forEach((el) => {
      gsap.from(el, {
        scrollTrigger: { trigger: el, start: 'top 98%' },
        y: 32,
        clipPath: 'inset(0 0 42% 0)',
        duration: 0.91,
        ease: 'power3.out',
      });
    });
    gsap.from('#contact h2', {
      scrollTrigger: { trigger: '#contact', start: 'top 82%' },
      xPercent: -4,
      letterSpacing: '-.035em',
      duration: 1.1,
      ease: 'power3.out',
    });
  }
  return scrub;
}
