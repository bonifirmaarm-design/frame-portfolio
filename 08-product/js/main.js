import { simulate, winds, notes, sum, unitNames, speed, end } from './data.js';
import { plot, curve } from './charts.js';
const $ = (q) => document.querySelector(q),
  all = (q) => [...document.querySelectorAll(q)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const storage = 'anemra-prefs-v1',
  defaults = { theme: 'light', units: 'ms', range: 0 };
let prefs = { ...defaults };
try {
  const s = JSON.parse(localStorage.getItem(storage));
  if (
    s &&
    ['light', 'dark'].includes(s.theme) &&
    Object.hasOwn(unitNames, s.units) &&
    [0, 1, 2].includes(s.range)
  )
    prefs = s;
} catch {}
let range = prefs.range,
  mode = 1,
  data = simulate(mode),
  tab = 'overview',
  sort = 'id',
  direction = 1,
  selected = 0,
  model,
  wire = false,
  playing = !reduced.matches;
const unit = () => unitNames[prefs.units],
  wind = (v) => speed(v, prefs.units) + ' ' + unit();
const nfmt = (n) => Math.round(n).toLocaleString('en-IE');
const arrow = '<svg aria-hidden="true" viewBox="0 0 24 24"><use href="#go"/></svg>';
function group(q, current) {
  all(q + ' button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === current)));
}
function bind(q, handler) {
  all(q + ' button').forEach((b, i) => (b.onclick = () => handler(i)));
}
function icon(q, name, desc) {
  $(q + ' use').setAttribute('href', '#' + name);
  $(q).title = desc;
  $(q).setAttribute('aria-label', desc);
}
function download(file, str, type) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([str], { type: type + ';charset=utf-8' }));
  link.download = file;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 3000);
}
// Navigation and scene controls
function menu(open) {
  $('#menu').setAttribute('aria-expanded', String(open));
  $('#menu').setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  $('#nav').classList.toggle('open', open);
  if (open) $('#nav a').focus();
}
$('#menu').onclick = () => menu(!$('#nav').classList.contains('open'));
document.addEventListener('click', (e) => {
  if (!e.target.closest('#menu')) menu(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('#nav').classList.contains('open')) {
    menu(false);
    $('#menu').focus();
  }
});
$('header').addEventListener('focusout', (e) => {
  if (e.relatedTarget && !$('header').contains(e.relatedTarget)) menu(false);
});
function animateScene(v) {
  playing = v;
  icon('#motion', v ? 'pause' : 'play', v ? 'Pause model' : 'Play model');
  model?.play(v);
}
const gl = $('#scene canvas');
if (gl.getContext('webgl2', { alpha: true, antialias: true })) {
  import('./scene.js')
    .then(({ createFarm }) => {
      model = createFarm($('#scene'), reduced);
      model?.wind(mode);
      animateScene(playing);
    })
    .catch(() => $('#scene').classList.remove('rendered'));
}
$('#mesh').onclick = () => {
  wire = !wire;
  $('#mesh').setAttribute('aria-pressed', String(wire));
  model?.mesh(wire);
};
$('#motion').onclick = () => animateScene(!playing);
$('#reset').onclick = () => model?.reset();
reduced.addEventListener('change', () => animateScene(!reduced.matches));
$('#pin').onclick = () => inspect(0);
bind('#wind', changeWind);
$('#condition').onchange = (e) => changeWind(e.target.selectedIndex);
function changeWind(i) {
  mode = i;
  data = simulate(mode);
  model?.wind(i);
  syncWind();
  overview();
  fleet();
}
function syncWind() {
  group('#wind', mode);
  $('#condition').selectedIndex = mode;
  $('#speed').textContent = speed(winds[mode], prefs.units);
  $('.unit').textContent = unit();
  $('#watts').textContent = data.rows.at(-1).power.toFixed(1);
  $('#pin span').textContent = data.fleet[0].power.toFixed(2) + ' MW';
}
// Analytics
function showTab(next) {
  tab = next;
  all('.tabs button').forEach((b) => b.setAttribute('aria-pressed', String(b.id === next + '-btn')));
  all('.pane').forEach((p) => (p.hidden = p.id !== tab));
  $('.export').disabled = tab === 'prefs' || (tab === 'fleet' && !filtered.length);
  $('.export').style.visibility = tab === 'prefs' ? 'hidden' : 'visible';
  $('.export').title = tab === 'fleet' ? 'Download filtered fleet' : 'Download visible power history';
  if (!reduced.matches && window.gsap)
    gsap.fromTo(
      '#' + tab,
      { y: 8, opacity: 0.66 },
      { y: 0, opacity: 1, duration: 0.32, clearProps: 'transform,opacity', overwrite: true },
    );
  window.ScrollTrigger?.refresh();
}
all('.tabs button').forEach((b) => (b.onclick = () => showTab(b.getAttribute('aria-controls'))));
$('#review').onclick = () => {
  showTab('fleet');
  $('#fleet-btn').focus({ preventScroll: true });
  $('.tabbar').scrollIntoView({ block: 'start' });
};
bind('.period', (i) => {
  range = i;
  overview();
});
function spark(values) {
  const path = curve(values, Math.max(...values) * 1.13, 100, 36);
  return `<svg aria-hidden="true" viewBox="0 0 100 36" preserveAspectRatio="none"><path fill="currentColor" fill-opacity=".08" stroke="none" d="${path} L100,36 H0 Z"/><path d="${path}" vector-effect="non-scaling-stroke" stroke-width="2"/></svg>`;
}
function overview() {
  group('.period', range);
  const s = data.series(range),
    interval = ['24h', '7d', '30d'][range],
    factor = range ? 24 : 1;
  const actual = data.rows.at(-1);
  const ready = data.fleet.filter((t) => t.state !== 'Offline').length;
  const stats = [
    [
      'Farm output',
      actual.power.toFixed(1),
      'MW',
      ((actual.power / 48) * 100).toFixed(1) + '% of capacity',
      spark(data.rows.slice(-24).map((r) => r.power)),
    ],
    [
      'Generation · ' + interval,
      nfmt(sum(s, 'power') * factor),
      'MWh',
      nfmt((sum(s, 'target') - sum(s, 'power')) * factor) + ' MWh below target',
      spark(s.map((a) => a.power)),
    ],
    [
      'Available now',
      ready,
      '/ 12',
      '1 limited · 1 offline',
      `<svg viewBox="0 0 100 36" preserveAspectRatio="none" aria-hidden="true" stroke="none" fill="currentColor">${data.fleet.map((v, i) => `<rect width="5.5" height="33" x="${8.45 * i}" y="2" rx="1.8" opacity="${v.state === 'Offline' ? 0.17 : 1}" fill="${v.state === 'Limited' ? '#d89d39' : 'currentColor'}"/>`).join('')}</svg>`,
    ],
  ];
  $('.kpis').innerHTML = stats
    .map(
      ([label, value, u, sub, visual]) =>
        `<div class="panel"><small>${label}</small><div><b>${value}</b> ${u}</div><span class="micro">${sub}</span>${visual}</div>`,
    )
    .join('');
  plot($('#trace'), s, range !== 0);
  $('.events').innerHTML = notes
    .map(({ id, title }) => {
      const t = data.fleet[id];
      const info = id === 6 ? 'Inspect yaw alignment' : 'Scheduled maintenance';
      return `<button data-index="${id}"><i class="${t.state.toLowerCase()}"></i><b>${t.id} · ${title}</b><span>${info} <br>${t.power.toFixed(2)} of ${t.target.toFixed(2)} MW</span>${arrow}</button>`;
    })
    .join('');
}
$('.events').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) inspect(+b.dataset.index);
};
// Fleet, filtering, sorting and asset inspection
let filtered = [];
function state(t) {
  return `<span class="state"><i class="${t.state.toLowerCase()}"></i>${t.state}</span>`;
}
function fleet() {
  const clean = (s) => s.toLowerCase().replace(/[\s–-]/g, '');
  const key = clean($('#query').value);
  const status = $('#status');
  filtered = data.fleet.filter(
    (t) => (!status.selectedIndex || t.state === status.value) && clean(t.id + ' ' + t.zone).includes(key),
  );
  filtered.sort(
    (a, b) => direction * (typeof a[sort] === 'number' ? a[sort] - b[sort] : a[sort].localeCompare(b[sort])),
  );
  $('tbody').innerHTML = filtered
    .map(
      (t) =>
        `<tr data-index="${t.j}"><td><button aria-label="Inspect ${t.id}">${t.id}</button></td><td>${t.zone}</td><td>${state(t)}</td><td>${wind(t.wind)}</td><td>${t.power.toFixed(2)} MW</td><td>${Math.round(t.load)}%<span class="load"><i style="width:${t.load}%"></i></span></td><td>${arrow}</td></tr>`,
    )
    .join('');
  $('#matches').textContent = filtered.length + ' of 12 turbines';
  $('#empty').hidden = filtered.length > 0;
  if (tab === 'fleet') $('.export').disabled = !filtered.length;
  all('[data-sort]').forEach((b) => {
    if (b.dataset.sort === sort)
      b.parentElement.setAttribute('aria-sort', direction === 1 ? 'ascending' : 'descending');
    else b.parentElement.removeAttribute('aria-sort');
  });
}
$('#status').onchange = $('#query').oninput = fleet;
$('#empty button').onclick = () => {
  $('#query').value = '';
  $('#status').selectedIndex = 0;
  fleet();
  $('#query').focus();
};
all('[data-sort]').forEach(
  (b) =>
    (b.onclick = () => {
      direction = b.dataset.sort === sort ? -direction : 1;
      sort = b.dataset.sort;
      fleet();
    }),
);
$('tbody').onclick = (e) => {
  const tr = e.target.closest('tr');
  if (tr) inspect(+tr.dataset.index);
};
function inspect(i) {
  selected = i;
  const t = data.fleet[i],
    note =
      notes.find((n) => n.id === i)?.note || 'Tracking the expected power curve. No open maintenance items.';
  $('#asset').textContent = t.id;
  $('.asset-content').innerHTML = `<p>${state(t)} · ${t.zone} · 4 MW</p>
  <div class="asset-stats"><div><small>Output</small><br><b>${t.power.toFixed(2)}</b> MW</div><div><small>Wind</small><br><b>${speed(t.wind, prefs.units)}</b> ${unit()}</div><div><small>Load</small><br><b>${Math.round(t.load)}</b> %</div></div>
  <div class="micro">24h power · 29 May 2026 16:00 UTC</div><div id="short"></div>
  <div class="micro">Field note</div><p>${note}</p>`;
  plot($('#short'), data.series(0, i), false, true);
  if (!$('#detail').open) $('#detail').showModal();
}
$('#detail .round').onclick = () => $('#detail').close();
$('#detail').onclick = (e) => {
  // Keyboard activation of a child button reports (0, 0), outside the dialog.
  if (e.target !== e.currentTarget) return;
  const b = e.currentTarget.getBoundingClientRect();
  if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
    e.currentTarget.close();
};
$('#more').onclick = () => inspect((selected + 1) % 12);
$('.export').onclick = () => {
  const rows =
    tab === 'fleet'
      ? [
          [
            'Asset',
            'Zone',
            'Status',
            'Observed (UTC)',
            'Wind (' + unit() + ')',
            'Output (MW)',
            'Target (MW)',
            'Load (%)',
          ],
          ...filtered.map((t) => [
            t.id,
            t.zone,
            t.state,
            new Date(end).toISOString(),
            speed(t.wind, prefs.units),
            t.power.toFixed(2),
            t.target.toFixed(2),
            t.load.toFixed(1),
          ]),
        ]
      : [
          ['Interval end (UTC)', 'Hours', 'Mean output (MW)', 'Mean target (MW)', 'Energy (MWh)'],
          ...data
            .series(range)
            .map((r) => [
              new Date(r.time).toISOString(),
              range ? 24 : 1,
              r.power.toFixed(3),
              r.target.toFixed(3),
              (r.power * (range ? 24 : 1)).toFixed(3),
            ]),
        ];
  download('anemra-demo-' + tab + '.csv', rows.map((r) => r.join(',')).join('\r\n'), 'text/csv');
};
// Preferences
function applyPrefs(save = true) {
  $('#appearance').value = document.documentElement.dataset.theme = prefs.theme;
  $('#units').value = prefs.units;
  $('#range').value = prefs.range;
  const night = prefs.theme === 'dark';
  icon('#theme', night ? 'sun' : 'moon', night ? 'Switch to light theme' : 'Switch to dark theme');
  $('meta[name="theme-color"]').content = night ? '#0b211d' : '#f5f5ec';
  model?.theme();
  syncWind();
  overview();
  fleet();
  if (save) {
    try {
      localStorage.setItem(storage, JSON.stringify(prefs));
      $('#saved').textContent = 'Saved locally';
    } catch {
      $('#saved').textContent = 'For this session only';
    }
  }
}
$('#appearance').onchange = (e) => {
  prefs.theme = e.target.value;
  applyPrefs();
};
$('#theme').onclick = () => {
  prefs.theme = prefs.theme === 'dark' ? 'light' : 'dark';
  applyPrefs();
};
$('#units').onchange = (e) => {
  prefs.units = e.target.value;
  applyPrefs();
};
$('#range').onchange = (e) => {
  prefs.range = range = +e.target.value;
  applyPrefs();
};
$('#defaults').onclick = () => {
  prefs = { ...defaults };
  range = 0;
  applyPrefs();
};
applyPrefs(false);
// Illustrative site priced per turbine, no data leaves the browser
let yearly = false;
function estimate() {
  const count = +$('#number').value;
  $('.estimate output').textContent = count;
  group('#billing', Number(yearly));
  all('.plans article').forEach((plan, i) => {
    const price = (i + 1) * 12 * (yearly ? 10 : 1),
      term = yearly ? 'year' : 'month';
    plan.querySelector('.amount strong').textContent = '€' + nfmt(count * price);
    plan.querySelector('.amount span').textContent = '/ ' + term;
    plan.querySelector('.price-unit').textContent = `€${price} per turbine per ${term}`;
    const btn = plan.querySelector('button');
    btn.onclick = () =>
      download(
        'anemra-' + btn.dataset.quote.toLowerCase() + '-estimate.txt',
        `Anemra · ${btn.dataset.quote}\nIllustrative estimate only\n\n${count} × €${price} per turbine per ${term}\n€${nfmt(count * price)} per ${term}\n\n${[...plan.querySelectorAll('li')].map((e) => '• ' + e.textContent).join('\n')}\n\nNo account, payment or commitment.`,
        'text/plain',
      );
  });
}
bind('#billing', (i) => {
  yearly = Boolean(i);
  estimate();
});
$('#number').oninput = estimate;
estimate();
if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    for (const block of ['.ops', '.plans'])
      gsap.from(block + ' > *', {
        y: 27,
        opacity: 0.33,
        ease: 'power2.out',
        stagger: 0.09,
        duration: 0.68,
        scrollTrigger: { trigger: block, start: 'top 94%' },
        clearProps: 'opacity,transform',
      });
    gsap.fromTo(
      '#operations img',
      { yPercent: -6 },
      {
        yPercent: 6,
        ease: 'none',
        scrollTrigger: { trigger: '#operations figure', start: 'top bottom', end: 'bottom top', scrub: 0.6 },
      },
    );
  });
  all('.steps details').forEach((d) => d.addEventListener('toggle', () => ScrollTrigger.refresh()));
}
