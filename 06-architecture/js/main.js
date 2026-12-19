import { animate } from './animations.js';
const el = (selector) => document.querySelector(selector);
const all = (selector) => document.querySelectorAll(selector);
const pressed = (button, value) => button.setAttribute('aria-pressed', String(value));

// The menu is a disclosure. Focus stays on the page, including on mobile.
const header = el('.hero header'),
  menu = el('#menu');
function disclose(open) {
  header.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  if (open) el('#links a').focus({ preventScroll: true });
}
menu.onclick = () => disclose(!header.classList.contains('open'));
matchMedia('(max-width: 840px), (max-aspect-ratio: 9/10)').addEventListener('change', () => disclose(false));
document.addEventListener('click', (event) => {
  if (!menu.contains(event.target)) disclose(false);
});
document.addEventListener('focusin', (event) => {
  if (!header.contains(event.target)) disclose(false);
});

// An art-directed crossfade between matched exterior views.
const slider = el('#hour');
const daylight = { value: 0 },
  exterior = el('.day-view'),
  caption = exterior.alt;
let transition;
function updateTime() {
  const weight = Math.round(daylight.value);
  slider.value = weight;
  const minutes = 3 * weight + 17 * 60;
  const time = Math.floor(minutes / 60) + ':' + String(minutes % 60).padStart(2, '0');
  el('#clock').value = time;
  slider.setAttribute('aria-valuetext', time);
  pressed(el('#day'), weight === 0);
  pressed(el('#night'), weight === 100);
  el('.night-view').style.opacity = weight / 100;
  exterior.alt =
    weight < 50 ? caption : 'A lamp glows behind the glass of a limestone house overlooking the pool at dusk.';
}
function setTime(value, tween = false) {
  transition?.kill();
  if (tween && animate()) {
    transition = gsap.to(daylight, { value, duration: 1.2, ease: 'power2.inOut', onUpdate: updateTime });
  } else {
    daylight.value = value;
    updateTime();
  }
}
slider.oninput = () => setTime(slider.valueAsNumber);
el('#day').onclick = () => setTime(0, true);
el('#night').onclick = () => setTime(100, true);
setTime(slider.valueAsNumber);

// The floor plan, full-bleed interior gallery and detail view share a selection.
const rooms = [
  [
    'living',
    'Living room',
    'Paper lantern and linen sofa facing the pine courtyard',
    el('.slide-copy p').textContent,
  ],
  [
    'kitchen',
    'Kitchen',
    'Limestone island and oak cabinets beneath a skylight',
    'A strip of high glass draws sunlight across the oak cupboards and down the face of the stone island.',
  ],
  [
    'bedroom',
    'Bedroom',
    'Low oak bed and a view of pines through sheer curtains',
    'The bedroom looks away from the pool. A thin linen curtain filters the last of the afternoon light.',
  ],
  [
    'bath',
    'Bath',
    'Stone soaking tub under an olive tree',
    'The bath sits beneath an opening in the roof, with just enough room for an olive tree to grow.',
  ],
];
let index = 0;
const dialog = el('#visit');
function select(item, move = true) {
  const next = (item + rooms.length) % rooms.length;
  const [file, title, description, story] = rooms[next];
  for (const target of ['.slide img', '.source img', '.plan-preview img']) {
    const photo = el(target);
    const src = 'assets/images/' + file + '.webp';
    if (photo.getAttribute('src') === src) continue;
    photo.src = src;
    photo.alt = target === '.plan-preview img' ? '' : description;
    if (move && animate() && photo.offsetWidth) {
      gsap.fromTo(
        photo,
        { scale: 1.045, autoAlpha: 0.54 },
        {
          scale: 1,
          autoAlpha: 1,
          ease: 'power3.out',
          duration: 0.66,
          overwrite: true,
          clearProps: 'transform,opacity,visibility',
        },
      );
    }
  }
  for (const button of all('[data-room],[data-slide]'))
    pressed(button, Number(button.dataset.slide ?? button.dataset.room) === next);
  for (const label of all('.counter')) label.textContent = '0' + (next + 1) + ' / 04';
  for (const label of all('.slide-copy h2,#visit-title')) label.textContent = title;
  for (const note of all('.slide-copy p,.selection p,.room-description')) note.textContent = story;
  el('.plan-preview span').textContent = 'View ' + title.toLowerCase();
  index = next;
}
select(0, false);
for (const button of all('[data-room],[data-slide]'))
  button.onclick = () => select(Number(button.dataset.slide ?? button.dataset.room));
for (const button of all('.prev,.next'))
  button.onclick = () => select(index + (button.classList.contains('prev') ? -1 : 1));
for (const button of all('[data-visit],.plan-preview,.expand'))
  button.onclick = () => {
    select(Number(button.dataset.visit ?? index), false);
    dialog.showModal();
  };
el('.dismiss').onclick = () => dialog.close();
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && header.classList.contains('open')) {
    disclose(false);
    menu.focus();
    return;
  }
  if (event.altKey || event.ctrlKey || event.metaKey || !['ArrowLeft', 'ArrowRight'].includes(event.key))
    return;
  if (
    !dialog.open &&
    !event.target.closest('.rooms,.plan') &&
    !(
      event.target === document.body &&
      el('#rooms').getBoundingClientRect().top <= 0 &&
      el('#rooms').getBoundingClientRect().bottom >= innerHeight * 0.55
    )
  )
    return;
  event.preventDefault();
  select(index + (event.key === 'ArrowRight' ? 1 : -1));
});
for (const surface of all('.source,.slide,#maquette')) {
  let start;
  surface.addEventListener(
    'touchstart',
    (event) => {
      start = event.touches.length === 1 ? event.touches[0] : null;
    },
    { passive: true },
  );
  surface.addEventListener(
    'touchmove',
    (event) => {
      if (!start || !event.cancelable || event.touches.length !== 1) return;
      const finger = event.touches[0];
      // Avoid a native fling swallowing the next tap after a swipe or rotation.
      if (Math.abs(finger.clientX - start.clientX) > Math.abs(finger.clientY - start.clientY) * 1.5)
        event.preventDefault();
    },
    { passive: false },
  );
  if (surface.id === 'maquette') continue; // Its pointer handler rotates the model.
  surface.addEventListener(
    'touchend',
    (event) => {
      if (!start) return;
      const finger = event.changedTouches[0];
      const dx = finger.clientX - start.clientX;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(finger.clientY - start.clientY) * 1.5)
        select(index + (dx < 0 ? 1 : -1));
      start = null;
    },
    { passive: true },
  );
}

// Contact information stays local by default. A real endpoint can accept JSON.
const form = el('form'),
  submit = el('.request'),
  status = el('[role=status]'),
  endpoint = form.dataset.endpoint;
const prompt = endpoint ? '' : status.textContent;
if (endpoint) el('.request span').textContent = 'Request consultation';
status.textContent = prompt;
submit.disabled = false;
form.addEventListener('input', (event) => {
  status.textContent = prompt;
  const field = event.target;
  field.setCustomValidity(
    !field.value.trim()
      ? 'Please fill in this field.'
      : field.name === 'details' && field.value.trim().length < 12
        ? 'Please add a little more detail.'
        : '',
  );
});
form.onsubmit = async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const values = Object.fromEntries(new FormData(form));
  if (!endpoint) {
    status.textContent =
      'Preview for ' +
      values.name.trim() +
      ' · ' +
      values.project +
      '. Reply to ' +
      values.email +
      '. Demo only. Nothing was sent.';
    return;
  }
  submit.disabled = true;
  status.textContent = 'Sending…';
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error();
    status.textContent = 'Your enquiry has been sent.';
    form.reset();
  } catch {
    status.textContent = 'Your enquiry could not be sent. Please try again.';
  } finally {
    submit.disabled = false;
  }
};

// A local image of the same view covers loading, unsupported GPUs and context loss.
const viewer = el('.viewer');
async function loadModel() {
  try {
    const { mount } = await import('./scene.js');
    mount(viewer);
  } catch {
    viewer.classList.remove('ready');
  }
}
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        loadModel();
      }
    },
    { rootMargin: '96px' },
  );
  observer.observe(viewer);
} else loadModel();
