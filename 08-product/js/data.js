// An artificial 30-day observation window ending at 16:00 UTC on 29 May 2026.
// All chart samples, snapshots and exports are projections of the same observations.
export const end = Date.UTC(2026, 4, 29, 16);
export const unitNames = { ms: 'm/s', km: 'km/h', mph: 'mph' };
export const speed = (n, u) => (n * { ms: 1, km: 3.6, mph: 2.23694 }[u]).toFixed(1);
export const winds = [6.8, 10.8, 17.4];
export const periods = [24, 168, 720];
export const notes = [
  {
    id: 6,
    title: 'Output limited',
    note: 'Yaw inspection requested. Power capped at 55% of the weather target since 10:00 UTC.',
  },
  {
    id: 9,
    title: 'Service stop',
    note: 'Isolated at 06:00 UTC for scheduled gearbox maintenance. Next review at 18:00 UTC.',
  },
];
const clamp = (n, low = 0, high = 1) => Math.max(low, Math.min(n, high));
const offsets = [-0.34, 0.08, 0.54, 0.88, 0.04, -0.17, -0.44, -0.13, -0.34, 0.82, -0.66, -0.28];
const baseline = (i) =>
  9.68 +
  1.36 * Math.sin(i / 2.5) +
  1.22 * Math.sin(i / 5.15) -
  1.13 * Math.cos(i / 1.76) +
  1.34 * Math.sin(i / 27) -
  0.72 * Math.cos(i / 11) +
  0.98 * Math.sin(i / 16) +
  0.22 * Math.cos(i * 64);
export const sum = (arr, key) => arr.reduce((n, r) => n + r[key], 0);

function record(i, j, v) {
  const wind = v + offsets[j] + Math.sin(i * 0.17) * 0.42 * Math.cos(j * 0.46);
  const target = 4 * clamp((wind - 3) / 9) ** 2;
  const state = j === 6 && i <= 6 ? 'Limited' : j === 9 && i <= 10 ? 'Offline' : 'Generating';
  const efficiency =
    state === 'Offline' ? 0 : state === 'Limited' ? 0.55 : 0.966 - 0.019 * Math.cos(0.8 * j + 0.15 * i);
  const power = efficiency * target;
  return {
    zone: ['Headland', 'North Ridge', 'Inland'][Math.floor(j / 4)],
    id: `AR-${String(j + 1).padStart(2, '0')}`,
    state,
    wind,
    target,
    power,
    load: power * 25,
    j,
  };
}

export function simulate(mode) {
  const rows = Array.from({ length: 720 }, (_, i) => {
    const mix = clamp(1 - i / 9);
    const wind = winds[mode] * mix + (baseline(i) + 0.0673) * (1 - mix);
    const fleet = offsets.map((_, j) => record(i, j, wind));
    return { fleet, power: sum(fleet, 'power'), target: sum(fleet, 'target'), time: end - 3600000 * i };
  }).reverse();
  const fleet = rows.at(-1).fleet;
  function series(period, j) {
    const n = periods[period],
      window = rows.slice(-n),
      points = [];
    const step = period === 0 ? 1 : 24;
    for (let i = 0; i < n; i += step) {
      const slice = window.slice(i, i + step);
      const group = j === undefined ? slice : slice.map((s) => s.fleet[j]);
      points.push({
        time: slice.at(-1).time,
        power: sum(group, 'power') / step,
        target: sum(group, 'target') / step,
      });
    }
    return points;
  }
  return { rows, fleet, series };
}
