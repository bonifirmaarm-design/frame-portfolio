import { animate } from './animations.js';
const $ = (s) => document.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let speaker,
  wood = 'walnut';
const join = $('#join');
const stage = $('.stage');
let current = 0;
const clamp = (n) => Math.min(1, Math.max(0, n));
const step = (a, b) => {
  const t = clamp((current - a) / (b - a));
  return t * t * (3 - 2 * t);
};
function poster() {
  const mode =
    current < 0.46
      ? ''
      : current < 1.53
        ? 'macro-'
        : current >= 2.8
          ? 'front-'
          : join.getAttribute('aria-pressed') !== 'true'
            ? 'inside-'
            : '';
  const fallback = $('.fallback');
  const source = 'assets/images/' + mode + wood + '.webp';
  if (fallback.getAttribute('src') !== source) {
    fallback.src = source;
    fallback.alt =
      $('.finishes [aria-pressed=true]').title +
      ' Forma 01 loudspeaker' +
      (mode === 'inside-' ? ' with detached drivers' : mode === 'macro-' ? ' bass driver' : '');
  }
  fallback.dataset.mode = mode || (current > 1.5 ? 'rebuild' : 'hero');
}
function visibility(selector, value) {
  const node = $(selector);
  node.style.opacity = value;
  node.style.visibility = value <= 0.002 ? 'hidden' : 'visible';
}
function update() {
  const p = -$('.sequence').getBoundingClientRect().top / stage.offsetHeight;
  current = reduced ? (p < 0.52 ? 0 : p < 1.5 ? 1 : p < 2.76 ? 2.16 : 3.4) : p;
  const macro = step(0.49, 0.81) - step(1.11, 1.43),
    parts = step(1.7, 1.98) - step(2.34, 2.52);
  const night = step(0.15, 0.55) - step(2.46, 2.94);
  visibility('.front', 1 - step(0.015, 0.13));
  visibility('.titling', 1 - step(0.04, 0.275));
  visibility('.darkroom', night);
  visibility('.lighting', 1 - step(0.17, 0.5));
  visibility('.vignette', step(0.22, 0.58) - step(1.2, 1.64));
  visibility('.macro', macro);
  visibility('.build', parts);
  if (current >= 2.46 && audio) stop();
  visibility('#listen', 1 - step(2.34, 2.46));
  $('#listen').classList.toggle('lit', current > 0.29);
  visibility('.drawing', step(2.81, 3.15));
  visibility('.measure', step(3, 3.29));
  visibility('.numbers', step(2.87, 3.21));
  $('.product').style.opacity = 1 - step(2.92, 3.22);
  $('.product').style.pointerEvents = current > 0.16 ? 'none' : 'auto';
  $('canvas').tabIndex = current > 0.16 ? -1 : 0;
  $('h1 span').style.transform = 'translateX(' + -16 * step(0, 0.325) + '%)';
  $('h1 span:last-child').style.transform = 'translateX(' + 33 * step(0, 0.32) + '%)';
  for (const [sel, val] of [
    ['.macro', macro],
    ['.build', parts],
  ])
    $(sel).style.transform = 'translateY(' + (1 - val) * 28 + 'px)';
  if ((p < 1.25 || p > 2.58) && join.getAttribute('aria-pressed') === 'true') setClose(false);
  speaker?.explode(current);
  if (!speaker || document.body.classList.contains('still')) poster();
}
function setClose(closed) {
  speaker?.close(closed);
  join.setAttribute('aria-pressed', String(closed));
  join.firstChild.textContent = closed ? 'Separate drivers' : 'Reassemble';
  if (document.body.classList.contains('still')) poster();
}
join.addEventListener('click', () => setClose(join.getAttribute('aria-pressed') !== 'true'));
$('canvas').addEventListener('webglcontextlost', poster);
import('./scene.js')
  .then(async ({ makeSpeaker }) => {
    speaker = await makeSpeaker($('canvas'), reduced);
    speaker.finish(wood);
    update();
  })
  .catch(() => {
    document.body.classList.add('still');
    poster();
  });
for (const b of document.querySelectorAll('.finishes button')) {
  b.addEventListener('click', () => {
    wood = b.dataset.wood;
    speaker?.finish(wood);
    $('#selected').textContent = b.title;
    document.querySelector('.finishes [aria-pressed=true]').setAttribute('aria-pressed', 'false');
    b.setAttribute('aria-pressed', 'true');
    poster();
  });
}
function menu(show) {
  $('header').classList.toggle('open', show);
  $('.menu').setAttribute('aria-expanded', String(show));
  if (show) $('#links a').focus({ preventScroll: true });
}
$('.menu').addEventListener('click', () => menu(!$('header').classList.contains('open')));
document.addEventListener('click', (e) => {
  if (!e.target.closest('.menu')) menu(false);
});
document.addEventListener('focusin', (e) => {
  if (!e.target.closest('header')) menu(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('header').classList.contains('open')) {
    menu(false);
    $('.menu').focus();
  }
});
function plan() {
  const d = +$('#distance').value,
    span = (d * 2) / Math.sqrt(3),
    x = span * 32,
    y = 67 + d * 64;
  $('#length').value = d.toFixed(1) + ' m';
  $('#left').setAttribute('transform', 'translate(' + (200 - x) + ' 67) rotate(-17)');
  $('#right').setAttribute('transform', 'translate(' + (200 + x) + ' 67) rotate(17)');
  $('#ray').setAttribute('d', `M${200 - x} 67L200 ${y} ${200 + x} 67`);
  $('#line').setAttribute('d', `M${200 - x} 28v12m0-6h${x * 2}m0-6v12`);
  $('#listener').setAttribute('transform', 'translate(200 ' + y + ')');
  $('#breadth').textContent = span.toFixed(2) + ' m';
}
$('#distance').addEventListener('input', plan);
plan();
const form = $('form'),
  status = $('[role=status]');
if (form.dataset.endpoint) status.textContent = '';
else {
  const demoNotice = status.textContent;
  form.addEventListener('input', () => {
    if (status.textContent !== demoNotice) status.textContent = demoNotice;
  });
}
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!form.dataset.endpoint) {
    status.textContent =
      'Your request passed validation. This is a demo, so no booking was made or data sent.';
    return;
  }
  const send = $('form button');
  send.disabled = true;
  status.textContent = 'Sending…';
  try {
    const response = await fetch(form.dataset.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), finish: wood }),
    });
    if (!response.ok) throw Error();
    status.textContent = 'Thank you. We’ll email you to arrange a time.';
    form.reset();
  } catch {
    status.textContent = 'We couldn’t send your request. Please try again.';
  } finally {
    send.disabled = false;
  }
});
// Original four-bar étude, rendered locally with simple sine partials.
let audio, timer, meter, frame;
const timeSamples = new Uint8Array(512);
function wave() {
  let d = '';
  for (let i = 0; i < 41; i++) {
    const h = meter
      ? Math.abs(timeSamples[9 * i] - 128) * 0.45
      : 0.7 + (1 + 0.92 * Math.cos(i * 0.72)) * (1 + 0.52 * Math.sin(i * 3.2)) * 4.3 * Math.sin(i * 0.077);
    const v = Math.min(15, Math.max(1, h));
    d += 'M' + i * 3 + ' ' + (16 - v).toFixed(1) + 'v' + (2 * v).toFixed(1);
  }
  $('#wave path').setAttribute('d', d);
}
function oscillate() {
  if (!meter) return;
  meter.getByteTimeDomainData(timeSamples);
  // The rendered cone follows the low-passed waveform with scaled excursion.
  const sample = (timeSamples[0] - 128) / 128;
  speaker?.sound(Math.min(0.057, Math.max(-0.024, sample * 0.164)));
  wave();
  frame = requestAnimationFrame(oscillate);
}
wave();
const play = $('#listen');
function stop() {
  clearInterval(timer);
  cancelAnimationFrame(frame);
  meter = null;
  wave();
  speaker?.sound(0);
  audio?.close();
  audio = null;
  play.setAttribute('aria-pressed', 'false');
  $('#toggle').textContent = 'Play sound';
}
play.addEventListener('click', async () => {
  if (audio) return stop();
  try {
    const stream = (audio = new AudioContext());
    await stream.resume();
    if (audio !== stream) return;
    const master = audio.createGain();
    master.gain.value = 0.18;
    master.connect(audio.destination);
    const low = audio.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 320;
    meter = audio.createAnalyser();
    meter.fftSize = 512;
    master.connect(low).connect(meter);
    oscillate();
    const echo = audio.createDelay();
    echo.delayTime.value = 0.49;
    const wet = audio.createGain();
    wet.gain.value = 0.29;
    master.connect(echo).connect(wet).connect(audio.destination);
    const chords = [
      [41, 57, 60, 64, 67],
      [45, 55, 59, 64, 72],
      [38, 53, 60, 65, 69],
      [43, 55, 59, 62, 69],
    ];
    let i = 0,
      when = audio.currentTime;
    function tick() {
      if (when > audio.currentTime + 0.12) return;
      const chord = chords[(i >> 3) % 4],
        key = chord[[0, 2, 4, 1, 3, 2, 1, 4][i % 8]];
      for (const harmonic of [1, 2, 3]) {
        const osc = audio.createOscillator(),
          gain = audio.createGain();
        osc.frequency.value = 440 * 2 ** ((key - 69) / 12) * harmonic;
        gain.gain.setValueAtTime(0, when);
        gain.gain.linearRampToValueAtTime((key < 50 ? 1.5 : 0.65) / harmonic ** 2, when + 0.024);
        gain.gain.exponentialRampToValueAtTime(0.0001, when + 3.3 / harmonic);
        osc.connect(gain).connect(master);
        osc.start(when);
        osc.stop(when + 3.4);
      }
      i++;
      when = Math.max(audio.currentTime, when + 0.36);
    }
    tick();
    timer = setInterval(tick, 85);
    play.setAttribute('aria-pressed', 'true');
    $('#toggle').textContent = 'Stop sound';
  } catch {
    stop();
    $('#toggle').textContent = 'Audio unavailable';
  }
});
window.addEventListener('pagehide', stop);
window.addEventListener('scroll', update, { passive: true });
window.addEventListener('resize', update);
update();
animate(reduced);
