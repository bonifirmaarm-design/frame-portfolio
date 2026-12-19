import { makeScene } from './scene.js';
import { createBar } from './bar.js';
import { createCase } from './carton.js';
import { animate, switchTitle } from './animations.js';

const $ = (q) => document.querySelector(q),
  all = (q) => [...document.querySelectorAll(q)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const flavours = [
  {
    id: 'pink',
    title: 'Pink',
    fruit: 'Pink grapefruit',
    base: '#ff749f',
    pack: '#dc144e',
    skin: '#ffa22c',
    flesh: '#fb534a',
    dark: '#a50c2c',
    tasting:
      'Tart pink grapefruit opens with a little pithy bitterness. A pinch of Mediterranean sea salt rounds off the finish.',
    ingredients: 'Carbonated water, pink grapefruit juice (18%), cane sugar and sea salt.',
    nutr: '20 kcal · 4.7 g sugars',
    serve: 'The Saler',
    items: '165 ml Pink Pop, 1 sprig of rosemary, a wedge of grapefruit and a pinch of flaky salt.',
    method:
      'Wet half the rim of a glass with the grapefruit and dip it in the salt. Clap the rosemary between your palms, tuck it into the ice and pour in Pink Pop.',
  },
  {
    id: 'lime',
    title: 'Lime',
    fruit: 'Lime & basil',
    base: '#c0e551',
    pack: '#0a7950',
    skin: '#74b82d',
    flesh: '#b5db3c',
    dark: '#688c20',
    tasting:
      'A clean hit of fresh lime, softened by a cold infusion of sweet basil. This is our driest soda and a favourite alongside grilled fish.',
    ingredients: 'Carbonated water, lime juice (18%), cane sugar and basil infusion.',
    nutr: '18 kcal · 4.1 g sugars',
    serve: 'Garden cooler',
    items: '165 ml Lime Pop, 3 ribbons of cucumber, 4 basil leaves and half a lime.',
    method:
      'Line the glass with cucumber. Press the basil gently with the lime juice, then add crushed ice and Lime Pop. Stir once with a long spoon.',
  },
  {
    id: 'sun',
    title: 'Sun',
    fruit: 'Orange & yuzu',
    base: '#ffae26',
    pack: '#f34b1b',
    skin: '#ff7a0a',
    flesh: '#ff9126',
    dark: '#ea4808',
    tasting:
      'Sweet Valencia oranges meet the floral sharpness of yuzu. The finish tastes like fresh zest, just as you peel the fruit.',
    ingredients: 'Carbonated water, orange juice (16%), cane sugar and yuzu juice (2%).',
    nutr: '22 kcal · 5.2 g sugars',
    serve: 'Golden hour',
    items: '165 ml Sun Pop, 60 ml cold green tea, 1 thin slice of ginger and a strip of orange peel.',
    method:
      'Rub the peel inside a tall glass. Fill with ice and add the tea. Pour Sun Pop slowly down the side and finish with the ginger slice.',
  },
];
const pour = createBar(flavours, reduced),
  carton = createCase(flavours, reduced);
let index = 0,
  scene;
const buttons = all('[data-flavour]');
function profile(i) {
  buttons.forEach((b, n) => {
    b.setAttribute('aria-pressed', i === n);
    const order = (n - i + 4) % 3;
    b.style.order = order;
    b.style.setProperty('--turn', (order - 1) * 11 + 'deg');
  });
  const f = flavours[i];
  $('.profile h2').textContent = f.title + ' Pop';
  $('.profile div>p').textContent = f.tasting;
  $('.profile details p').textContent = f.ingredients;
  $('.profile details p:last-child').textContent = 'Per 100 ml · ' + f.nutr;
}
function change(step) {
  index = (index + step + 3) % 3;
  const f = flavours[index];
  document.documentElement.style.setProperty('--bg', f.base);
  document.documentElement.style.setProperty('--depth', f.pack);
  $('h1').setAttribute('aria-label', f.title + ' Pop, sparkling ' + f.fruit.toLowerCase() + ' soda');
  $('.strike').textContent = f.title;
  $('.description h2').textContent = f.fruit;
  $('.number b').textContent = '0' + (index + 1);
  updatePoster(f.id);
  profile(index);
  recipe(index);
  scene?.change(index, step);
  switchTitle(reduced, step);
  $('[data-pack=one]').textContent = 'All ' + f.title;
  refreshPresets();
}
$('.next').onclick = () => change(1);
$('.prev').onclick = () => change(-1);
$('.spin').onclick = () => scene?.spin();
// Keep a horizontal spin from swallowing the next flavour or preset tap as a fling stop.
for (const surface of [$('.hero'), $('#carton')]) {
  let start;
  surface.addEventListener(
    'touchstart',
    (e) => {
      start = e.touches.length === 1 && !e.target.closest('button,a') ? e.touches[0] : null;
    },
    { passive: true },
  );
  surface.addEventListener(
    'touchmove',
    (e) => {
      if (!start || !e.cancelable || e.touches.length !== 1) return;
      const finger = e.touches[0];
      if (Math.abs(finger.clientX - start.clientX) > Math.abs(finger.clientY - start.clientY) * 1.5)
        e.preventDefault();
    },
    { passive: false },
  );
}
buttons.forEach((b, i) => (b.onclick = () => change(i - index)));
profile(0);
const recipes = all('[data-recipe]');
function recipe(i) {
  recipes.forEach((b, n) => b.setAttribute('aria-pressed', i === n));
  const f = flavours[i];
  $('#serves').style.setProperty('--mix-color', f.base);
  $('article h3').textContent = f.serve;
  $('article p').textContent = f.items;
  $('article p:last-child').textContent = f.method;
  pour(i);
}
recipes.forEach((b, i) => (b.onclick = () => change(i - index)));
recipe(0);
const menu = $('#menu');
document.addEventListener('focusin', (e) => {
  if (!e.target.closest('header')) close();
});
function close() {
  menu.setAttribute('aria-expanded', 'false');
}
menu.onclick = () => menu.setAttribute('aria-expanded', menu.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', (e) => {
  if (!menu.contains(e.target)) close();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    close();
    menu.focus();
  }
});

const form = $('form'),
  count = [4, 4, 4],
  rows = all('.counter'),
  result = $('.result');
const total = () => count.reduce((sum, n) => sum + n, 0);
function refreshPresets() {
  for (const b of all('.presets button'))
    b.setAttribute(
      'aria-pressed',
      b.dataset.pack === 'mix'
        ? count.every((n) => n === 4)
        : b.dataset.pack === 'one'
          ? count[index] === 12
          : total() === 0,
    );
}
for (const b of all('.presets button'))
  b.onclick = () => {
    for (let i = 0; i < 3; i++)
      count[i] = b.dataset.pack === 'mix' ? 4 : b.dataset.pack === 'one' && index === i ? 12 : 0;
    refresh();
  };
function refresh() {
  const n = total();
  rows.forEach((r, i) => {
    r.querySelector('input').value = count[i];
    r.querySelector('button').disabled = !count[i];
    r.querySelector('button:last-child').disabled = n === 12;
  });
  $('output').textContent =
    n +
    ' / 12 cans · ' +
    (n === 12 ? 'Case full. Remove one to swap flavours.' : 12 - n + ' more to fill your case.');
  refreshPresets();
  carton(count);
  result.textContent = '';
}
rows.forEach((r, i) =>
  r.querySelectorAll('button').forEach(
    (b, j) =>
      (b.onclick = () => {
        count[i] += j ? 1 : -1;
        refresh();
      }),
  ),
);
refresh();
form.addEventListener('input', () => (result.textContent = ''));
const endpoint = form.dataset.endpoint;
if (endpoint) {
  $('.demo').textContent = 'We’ll email you to confirm your order. No payment is taken here.';
  $('form .cta').firstChild.textContent = 'Request order ';
}
form.onsubmit = async (e) => {
  e.preventDefault();
  if (total() !== 12) {
    result.textContent = 'Please fill all twelve spaces before continuing.';
    return;
  }
  const data = Object.fromEntries(new FormData(form));
  if (!endpoint) {
    result.textContent =
      'Preview for ' +
      data.name +
      ' · ' +
      count.map((n, i) => n + ' × ' + flavours[i].title + ' Pop').join(', ') +
      '. Total €30. Nothing has been sent.';
    return;
  }
  $('form .cta').disabled = true;
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw Error();
    result.textContent = 'Request received. Check your inbox for the next steps.';
  } catch {
    result.textContent = 'We could not confirm your request. Please try again later.';
  } finally {
    $('form .cta').disabled = false;
  }
};
animate(reduced);
function updatePoster(id) {
  $('picture source').srcset = 'assets/images/mobile-' + id + '.webp';
  $('.fallback').src = 'assets/images/' + id + '.webp';
}
function fallback() {
  $('.shop').classList.add('flat');
  $('.shop').classList.remove('ready');
  updatePoster(flavours[index].id);
  scene = null;
}
$('#soda').addEventListener('webglcontextlost', fallback);
try {
  scene = await makeScene($('#soda'), flavours, reduced);
  if (index) scene.change(index, 1);
} catch (err) {
  fallback();
}
