export function animate(reduce) {
  if (reduce || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  gsap.ticker.lagSmoothing(0);
  gsap.from('h1', { duration: 1.04, ease: 'power3.out', clipPath: 'inset(100% 0% 0%)' });
  gsap.from('.lede p,.price', { opacity: 0, duration: 0.85, stagger: 0.09, y: 15, ease: 'power3.out' });
  gsap.from('.interior img', {
    scale: 1.18,
    scrollTrigger: { trigger: '.interior', start: 'top bottom', end: 'bottom 40%', scrub: 0.25 },
  });
  gsap.from('#ray', {
    strokeDashoffset: 100,
    scrollTrigger: { trigger: '.room', start: 'top bottom', end: 'bottom 80%', scrub: true },
  });
  gsap.from('.studio img', {
    clipPath: 'inset(0 100% 0 0)',
    duration: 1.25,
    ease: 'power3.out',
    scrollTrigger: { trigger: '.studio', start: 'top 85%' },
  });
  gsap.from('.story p', {
    y: 45,
    opacity: 0,
    stagger: 0.14,
    duration: 0.9,
    scrollTrigger: { trigger: '.story', start: 'top 85%' },
  });
  gsap.from('form label,form input', {
    y: 18,
    opacity: 0,
    duration: 0.64,
    stagger: 0.05,
    scrollTrigger: { trigger: 'form', start: 'top 95%' },
  });
}
