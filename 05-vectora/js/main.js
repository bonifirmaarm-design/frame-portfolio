import { choreography } from './animations.js';
const $ = (sel) => document.querySelector(sel);
let scene,
  view = 0,
  detail = 0;
const scrub = choreography(() => scene);
function fallback() {
  document.body.classList.add('no-gl');
  scene = null;
  scrub();
}
const canvas = $('canvas');
canvas.addEventListener('webglcontextlost', fallback);
if (
  window.WebGL2RenderingContext &&
  canvas.getContext('webgl2', { alpha: true, antialias: navigator.hardwareConcurrency > 4 })
) {
  import('./scene.js')
    .then((m) => m.makeScene(canvas, $('.viewport')))
    .then((s) => {
      scene = s;
      scene.view(view);
      scene.detail(detail);
      scrub();
    })
    .catch(fallback);
} else fallback();

function toggle(on) {
  $('#links').classList.toggle('open', on);
  $('#menu').setAttribute('aria-expanded', on);
  $('#menu').textContent = on ? 'Close' : 'Menu';
  if (on) $('#links a').focus({ preventScroll: true });
}
$('#menu').onclick = () => toggle(!$('#links').classList.contains('open'));
matchMedia('(max-width: 910px)').addEventListener('change', () => toggle(false));
document.addEventListener('focusin', (event) => {
  if ($('#links').classList.contains('open') && !event.target.closest('header')) toggle(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('#links').classList.contains('open')) {
    toggle(false);
    $('#menu').focus();
  }
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('#menu')) toggle(false);
});

document.querySelectorAll('.camera button').forEach(
  (el, i) =>
    (el.onclick = () => {
      view = (view + 2 + i * 2) % 3;
      $('.camera span').textContent = ['Flight view', 'Side view', 'Aft view'][view];
      scene?.view(view);
    }),
);
function selection(buttons, panels, fn) {
  const group = document.querySelectorAll(buttons),
    pages = document.querySelectorAll(panels);
  group.forEach(
    (b, i) =>
      (b.onclick = () => {
        group.forEach((el, j) => el.setAttribute('aria-pressed', j === i));
        pages.forEach((el, j) => (el.hidden = j !== i));
        fn(i);
      }),
  );
}
const pins = document.querySelectorAll('.pin');
selection('.tabs button', '.details>div', (i) => {
  detail = i;
  scene?.detail(i);
  pins.forEach((pin, j) => pin.setAttribute('aria-pressed', i === j));
});
pins.forEach((pin, i) => (pin.onclick = () => document.querySelectorAll('.tabs button')[i].click()));
selection('.profiles button', '.profiles>div:first-child>div', (i) => {
  const map = ['tidal-delta', 'irrigation', 'fire-scar'][i];
  const url = new URL('assets/images/' + map + '.webp', document.baseURI);
  document.documentElement.style.setProperty('--survey', 'url("' + url.href + '")');
  $('.survey b').textContent = ['Visible', 'Near infrared', 'Burn index'][i];
  $('#type').textContent = ['Coastal change', 'Crop stress', 'Wildfire recovery'][i];
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    $('.aperture').animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' });
});
const height = $('#height');
height.oninput = () => {
  const h = Number(height.value);
  const metres = (3 * h) / 520;
  $('#km').textContent = h + ' km';
  height.setAttribute('aria-valuetext', h + ' kilometres');
  $('#period').textContent = ((2 * Math.PI * Math.sqrt((6371 + h) ** 3 / 398600.4418)) / 60).toFixed(1);
  $('#res').textContent = metres.toFixed(2);
  $('#swath').textContent = ((metres * 2048) / 1000).toFixed(2);
  const scale = h / 810;
  $('.area').style.width = scale * 100 + '%';
  $('.sample').style.backgroundSize = 100 / scale + '% auto';
  $('.sample').style.filter = 'blur(' + (h - 400) * 0.0042 + 'px)';
};
height.oninput();
const form = $('form'),
  status = $('#status'),
  submit = $('form button'),
  endpoint = form.dataset.endpoint;
if (endpoint) {
  status.textContent = '';
  submit.firstChild.textContent = 'Send brief ';
}
const formHint = status.textContent;
form.addEventListener('input', (event) => {
  event.target.setCustomValidity('');
  if (!submit.disabled) status.textContent = formHint;
});
form.onsubmit = async (e) => {
  e.preventDefault();
  for (const field of form.querySelectorAll('[minlength]')) {
    if (field.value.trim().length < field.minLength) {
      field.setCustomValidity('Enter at least ' + field.minLength + ' characters.');
      field.reportValidity();
      return;
    }
  }
  const data = Object.fromEntries(new FormData(form));
  if (!endpoint) {
    status.textContent =
      'Brief checked for ' +
      data.name.trim() +
      '. Reply address: ' +
      data.email +
      '. Demo only. Nothing was sent.';
    return;
  }
  submit.disabled = true;
  status.textContent = 'Sending brief…';
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw Error();
    status.textContent = 'Brief received. The flight desk will reply by email.';
    form.reset();
  } catch {
    status.textContent = 'We could not deliver your brief. Please try again.';
  } finally {
    submit.disabled = false;
  }
};
