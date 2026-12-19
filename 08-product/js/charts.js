export function curve(values, high, width = 1000, height = 200) {
  const step = width / (values.length - 1);
  const y = (i) => height * (1 - values[i] / high);
  // Cubic Hermite interpolation with a zero tangent at local extrema.
  const m = (i) => {
    const l = y(i) - y(i - 1),
      r = y(i + 1) - y(i);
    return l * r > 0 ? (Math.sign(l) * Math.min(Math.abs(l), Math.abs(r))) / 3 : 0;
  };
  let path = `M0,${y(0)}`;
  for (let i = 1; i < values.length; i++)
    path += ` C${(i - 2 / 3) * step},${y(i - 1) + m(i - 1)} ${(i - 1 / 3) * step},${y(i) - m(i)} ${i * step},${y(i)}`;
  return path;
}
const fmt = (ms, days) =>
  days
    ? new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
    : new Date(ms).toISOString().slice(11, 16);
export function plot(parent, series, daily, asset = false) {
  const suffix = asset ? 'asset' : 'all',
    high = asset ? 4 : 48;
  const target = curve(
    series.map((s) => s.target),
    high,
  );
  const power = curve(
    series.map((s) => s.power),
    high,
  );
  const last = series.length - 1;
  const ticks = series
    .map((s, i) =>
      [
        0,
        ...(last === 6 ? [2, 4] : [Math.round(last * 0.25), Math.round(last * 0.5), Math.round(last * 0.75)]),
        last,
      ].includes(i)
        ? `<span class="axis x ${i === last ? 'last' : i === 0 ? 'first' : ''}" style="left:${(i / last) * 100}%">${fmt(s.time, daily)}</span>`
        : '',
    )
    .join('');
  const rows = [0, 1, 2, 3, 4];
  parent.innerHTML = `<div class="chart">
 <div class="legend"><span>Actual</span><span>Target</span><small>${daily ? '24h mean' : 'Hourly'} · MW</small></div>
 <div class="plot">
  <svg aria-hidden="true" viewBox="0 0 1000 200" preserveAspectRatio="none">
   <defs><linearGradient id="tint-${suffix}" x1="0" x2="0" y1="0" y2="1">
    <stop stop-color="var(--accent)" stop-opacity=".33"/><stop offset="1" stop-color="var(--accent)" stop-opacity=".02"/>
   </linearGradient></defs>
   <path class="grid" d="${rows.map((i) => 'M0 ' + i * 50 + 'h1000').join(' ')}"/>
   <path fill="url(#tint-${suffix})" stroke="none" d="${power} L1000,200 H0 Z"/>
   <path class="forecast" d="${target}"/>
   <path class="output" d="${power}"/>
  </svg>
  ${rows.map((i) => `<span class="axis" style="top:${i * 25}%">${high - (i * high) / 4}</span>`).join('')}
  ${ticks}
  <input type="range" min="0" max="${last}" step="1" value="${last}" aria-label="Inspect power at time" class="probe">
  <div class="line" aria-hidden="true"><i></i><div class="bubble"></div></div>
 </div></div>`;
  const range = parent.querySelector('input'),
    line = parent.querySelector('.line'),
    dot = line.querySelector('i'),
    bubble = line.querySelector('.bubble');
  function preview() {
    const i = +range.value,
      f = i / last,
      p = series[i];
    const label = `${fmt(p.time, true)} · ${fmt(p.time, false)} UTC`;
    const details = `Actual ${p.power.toFixed(2)} MW`,
      target = `Target ${p.target.toFixed(2)} MW`;
    range.setAttribute('aria-valuetext', `${label}. ${details}. ${target}`);
    line.style.left = f * 100 + '%';
    dot.style.top = (1 - p.power / high) * 100 + '%';
    bubble.innerHTML = `<strong>${label}</strong><b>${details}</b><span>${target}</span>`;
    bubble.style.transform = 'translateX(-' + (f < 0.5 ? 0 : 100) + '%)';
    bubble.style.top = p.power / high > 0.5 ? 'auto' : '5%';
    bubble.style.bottom = p.power / high > 0.5 ? '5%' : 'auto';
  }
  range.oninput = preview;
  range.onpointermove = (e) => {
    if (e.pointerType === 'mouse' && !e.buttons) {
      const bounds = range.getBoundingClientRect();
      range.value = Math.round(((e.clientX - bounds.left) / bounds.width) * last);
      preview();
    }
  };
  range.onpointerdown = () => range.parentElement.classList.add('hold');
  range.onblur = () => range.parentElement.classList.remove('hold');
  range.onpointerleave = () => {
    if (document.activeElement !== range) range.parentElement.classList.remove('hold');
  };
  preview();
}
