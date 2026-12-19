import { animate } from './animations.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const menu = document.querySelector('.menu'),
  header = document.querySelector('header');
function setMenu(open) {
  header.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  if (open) header.querySelector('nav a').focus({ preventScroll: true });
}
menu.addEventListener('click', () => setMenu(!header.classList.contains('open')));
document.addEventListener('click', (e) => {
  if (!menu.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && header.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});

const form = document.querySelector('form');
const status = form.querySelector('[role=status]'),
  submit = form.querySelector('button');
const endpoint = form.dataset.endpoint;
const demoNotice = status.textContent;
function resetPreview() {
  if (!endpoint && status.textContent !== demoNotice) status.textContent = demoNotice;
}
if (endpoint) {
  status.textContent = 'Your enquiry goes directly to our guide bureau.';
  submit.firstChild.textContent = 'Send enquiry ';
}
document.querySelectorAll('[data-choice]').forEach((a) =>
  a.addEventListener('click', () => {
    form.elements.peak.value = a.dataset.choice;
    resetPreview();
  }),
);
form.addEventListener('input', () => {
  const notes = form.elements.details;
  notes.setCustomValidity(
    notes.value.trim().length < 12 ? 'Please add a few details about your trip.' : '',
  );
  resetPreview();
});
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!endpoint) {
    status.textContent =
      'Your enquiry passed the checks. This demo has not sent or stored your details.';
    return;
  }
  submit.disabled = true;
  status.textContent = 'Sending…';
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    if (!response.ok) throw new Error();
    status.textContent = 'Thank you. A guide will reply by email.';
    form.reset();
  } catch {
    status.textContent = 'Your enquiry could not be sent. Please try again.';
  } finally {
    submit.disabled = false;
  }
});
submit.disabled = false;

const root = document.querySelector('#journey');
let steer,
  progress = 0,
  expedition = 0;
const routes = [...root.querySelectorAll('.route')];
const buttons = [...root.querySelectorAll('[data-route]')];
const refreshRoute = () => {
  root.querySelector('.label-peak').textContent = buttons[expedition].textContent;
  root.querySelector('.label-base').textContent = ['Klein Matterhorn', 'Ayas hut', 'Hörnli hut'][
    expedition
  ];
  root.dataset.selection = expedition;
  buttons.forEach((b, i) => {
    const selected = i === expedition;
    b.setAttribute('aria-pressed', selected);
    routes[i].hidden = !selected;
  });
  const path = root.querySelector('.itinerary path:nth-child(2)');
  if (!reduced && window.gsap) {
    gsap.fromTo(
      path,
      { strokeDashoffset: 1 },
      { strokeDashoffset: 0, duration: 1.04, ease: 'power2.inOut', overwrite: true },
    );
    gsap.fromTo(
      routes[expedition],
      { opacity: 0, y: 14 },
      { opacity: 1, y: 0, duration: 0.4, overwrite: true },
    );
  }
  steer?.(progress, expedition);
};
buttons.forEach((el, i) =>
  el.addEventListener('click', () => {
    expedition = i;
    refreshRoute();
    form.elements.peak.value = el.textContent;
    resetPreview();
  }),
);
form.elements.peak.addEventListener('change', () => {
  if (form.elements.peak.selectedIndex) {
    expedition = form.elements.peak.selectedIndex - 1;
    refreshRoute();
  }
});
animate(root, reduced, (t) => {
  progress = t;
  steer?.(t, expedition);
});
import('./scene.js')
  .then(({ landscape }) => landscape(root, reduced))
  .then((move) => {
    steer = move;
    steer?.(progress, expedition);
  })
  .catch((error) => {
    console.warn('Terrain unavailable. Using the illustrated view.', error);
    root.classList.remove('rendered');
  });
