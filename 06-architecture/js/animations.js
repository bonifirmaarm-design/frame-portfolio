const media = matchMedia('(prefers-reduced-motion: reduce)');
const gsap = window.gsap;
export const animate = () => !media.matches && gsap;
if (gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    gsap.from('.mast h1', {
      clipPath: 'inset(-15% -15% 92% -15%)',
      y: 23,
      duration: 1.04,
      ease: 'power3.out',
    });
    gsap.from('.landscape img', { scale: 1.045, duration: 1.65, ease: 'power2.out' });
    gsap.to('.landscape', {
      yPercent: 16,
      scale: 1.04,
      ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
    });
    for (const section of ['.copy', '.key', '.practice>div', '.split']) {
      gsap.from(section, {
        y: 32,
        opacity: 0,
        duration: 0.85,
        ease: 'power3.out',
        scrollTrigger: { trigger: section, start: 'top 96%', once: true },
      });
    }
    gsap.from('.practice img', {
      clipPath: 'inset(5% 10% 12% 0)',
      ease: 'none',
      scrollTrigger: { trigger: '.practice', start: 'top bottom', end: 'center 56%', scrub: 0.3 },
    });
  });
}
