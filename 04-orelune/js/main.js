import { animate } from './animations.js';
const $ = (s) => document.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let model = null,
  playing = true,
  active = 0;
const menu = $('.toggle');
const showMenu = (open) => {
  menu.setAttribute('aria-expanded', String(open));
  document.querySelectorAll('main,footer').forEach((el) => (el.inert = open));
  document.documentElement.style.overflow = open ? 'hidden' : '';
};
menu.onclick = () => showMenu(menu.getAttribute('aria-expanded') !== 'true');
$('header').addEventListener('click', (e) => {
  if (e.target.closest('a')) showMenu(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    showMenu(false);
    menu.focus();
  }
});
matchMedia('(max-width:840px),(max-aspect-ratio:9/10)').addEventListener('change', () => showMenu(false));

$('.motion').onclick = (e) => {
  playing = !playing;
  model?.play(playing);
  $('.motion').setAttribute('aria-label', playing ? 'Pause motion' : 'Play motion');
  $('.motion path').setAttribute('d', playing ? 'M9 5V19M15 5V19' : 'M7 5L18 12 7 19Z');
};
const finish = $('select[name="metal"]');
const alloys = [
  'A honeyed gleam that deepens in the hollows. Our original finish, in recycled 18ct gold.',
  'A cool, pale finish that lets the diamonds blend into the polished ridges. Recycled 18ct white gold.',
  'A touch of copper gives the curved edges of the ring a soft blush. Recycled 18ct rose gold.',
];
const plate = $('.plate img');
function choose(index) {
  if (index !== active) resetPreview();
  active = index;
  document
    .querySelectorAll('[data-finish]')
    .forEach((button) => button.setAttribute('aria-pressed', String(+button.dataset.finish === index)));
  finish.selectedIndex = index;
  $('#metal').textContent = finish.value;
  $('.still').src = 'assets/images/ondine-' + index + '.webp';
  $('.still').alt = 'The Ondine ring in ' + finish.value;
  const changed = plate.getAttribute('src') !== 'assets/images/ondine-' + (index + 3) + '.webp';
  $('.choice').textContent = alloys[index];
  $('.caption i').textContent = '0' + (index + 1);
  $('#finishes').dataset.choice = index;
  plate.src = 'assets/images/ondine-' + (index + 3) + '.webp';
  plate.alt = 'Ondine in ' + finish.value;
  if (!reduced && changed)
    plate.animate(
      [
        { opacity: 0.49, rotate: '-11deg' },
        { opacity: 1, rotate: '0deg' },
      ],
      { duration: 570, easing: 'ease-out' },
    );
  model?.setMetal(index);
}
finish.onchange = () => choose(finish.selectedIndex);
document
  .querySelectorAll('[data-finish]')
  .forEach((button) => (button.onclick = () => choose(+button.dataset.finish)));
$('#band').innerHTML = Array.from(
  { length: 28 },
  (_, i) => '<ellipse cx="130" cy="52" rx="74" ry="31" transform="rotate(' + (i - 14) * 1.8 + ' 130 52)"/>',
).join('');
$('#diameter').oninput = (e) => {
  const diameter = +e.target.value;
  $('#band').style.transform = 'scale(' + diameter / 17.2 + ')';
  $('output').textContent = diameter.toFixed(1) + ' mm';
  $('#size').textContent = Math.round(diameter * Math.PI);
};
const form = $('form'),
  status = $('.status'),
  endpoint = form.dataset.endpoint;
const demoNotice = status.textContent;
function resetPreview() {
  if (!endpoint && status.textContent !== demoNotice) status.textContent = demoNotice;
}
form.addEventListener('input', resetPreview);
if (endpoint) status.textContent = 'We will email you to arrange a time.';
form.onsubmit = async (e) => {
  e.preventDefault();
  const fields = Object.fromEntries(new FormData(form));
  if (!endpoint) {
    status.textContent =
      'Demo complete. Your ' +
      fields.meeting.toLowerCase() +
      ' request for Ondine in ' +
      fields.metal +
      ' was validated locally. Nothing was sent.';
    return;
  }
  const button = $('[type=submit]');
  button.disabled = true;
  status.textContent = 'Sending your request…';
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fields),
    });
    if (!response.ok) throw Error();
    form.reset();
    choose(active);
    status.textContent = 'Thank you. The atelier will be in touch to arrange a time.';
  } catch {
    status.textContent = 'Your request could not be confirmed. Please try again later.';
  } finally {
    button.disabled = false;
  }
};
form.querySelector('[type=submit]').disabled = false;
const canvas = $('canvas'),
  stage = $('.jewel');
function fallback() {
  document.body.classList.remove('live');
  stage.removeAttribute('tabindex');
  stage.removeAttribute('aria-label');
}
canvas.addEventListener('webglcontextlost', fallback);
try {
  const { createScene } = await import('./scene.js');
  model = createScene(canvas, stage, reduced);
  if (model) {
    document.body.classList.add('live');
    model.setMetal(active);
  } else fallback();
} catch {
  fallback();
}
animate(model, reduced);
