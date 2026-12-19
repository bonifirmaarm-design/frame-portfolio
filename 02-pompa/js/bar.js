const TAU = Math.PI * 2;
const clamp = (t) => Math.max(0, Math.min(1, t));
const ease = (t) => 1 - (1 - clamp(t)) ** 3;
const ink = '#54132c';
function picture(src) {
  const img = new Image();
  img.src = src;
  return img;
}
function stroke(c, d, style, w) {
  c.strokeStyle = style;
  c.lineWidth = w;
  c.stroke(new Path2D(d));
}
function oval(c, x, y, rx, ry, fill) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fillStyle = fill;
  c.fill();
}
function stops(g, colors) {
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
function paintIce(c, x, y, a) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.beginPath();
  c.roundRect(-59, -60, 118, 120, 23);
  c.fillStyle = stops(c.createLinearGradient(-59, -60, 59, 60), [
    '#ffffffde',
    '#fffad2aa',
    '#fff4',
    '#fff9',
  ]);
  c.fill();
  c.strokeStyle = '#fffc';
  c.lineWidth = 4;
  c.stroke();
  stroke(c, 'M-45 38L-45 -25Q-45 -46 -24 -46H16', '#fffe', 7);
  stroke(c, 'M-48 21L-16 7L4 12M-16 7L2 -18L14 -19', '#fffa', 3);
  oval(c, 32, 28, 8, 7, '#fff9');
  c.restore();
}
function render(c, t, f, pack, fruit, logo) {
  c.clearRect(0, 0, 900, 900);
  c.lineCap = 'round';
  c.save();
  c.translate(438, 455);
  c.rotate(-0.08 * t);
  c.beginPath();
  for (let i = 0; i < 60; i++) {
    const a = (TAU * i) / 60,
      r = i % 2 ? 354 : 416;
    c.lineTo(r * Math.sin(a), r * Math.cos(a));
  }
  c.fillStyle = '#fff5ce';
  c.fill();
  c.restore();
  c.save();
  c.translate(458, 805);
  c.scale(1, 0.125);
  const shade = c.createRadialGradient(0, 0, 2, 0, 0, 337);
  shade.addColorStop(0, '#5b031855');
  shade.addColorStop(1, '#5b031800');
  oval(c, 0, 0, 340, 340, shade);
  c.restore();
  const pour = ease((t - 0.18) * 5) - ease((t - 0.74) * 4.1);
  const fill = clamp((t - 0.28) * 2.12);
  const level = 757 - 389 * fill;
  const px = 649 - 154 * pour,
    py = 546 - 408 * pour,
    scale = 1 - 0.28 * pour;
  const angle = 0.13 - 1.955 * pour;
  if (pack.naturalWidth) {
    c.save();
    c.translate(px, py);
    c.rotate(angle);
    c.scale(scale, scale);
    c.drawImage(pack, -139, -252, 278, 504);
    c.restore();
  }
  const silhouette = new Path2D('M153 302Q310 251 474 302L443 769Q437 807 310 807Q185 807 181 769Z');
  c.fillStyle = stops(c.createLinearGradient(149, 0, 475, 0), [
    '#78373d33',
    '#fffc',
    '#fffa',
    '#fff5',
    '#fffa',
    '#66072242',
  ]);
  c.fill(silhouette);
  c.lineWidth = 6;
  c.strokeStyle = '#6b2b3659';
  c.stroke(silhouette);
  oval(c, 313, 302, 161, 29, '#ffeebf44');
  c.strokeStyle = '#fff9';
  c.lineWidth = 6;
  c.stroke();
  if (fill > 0 && fill < 1) {
    const fromX = px + 244 * scale * Math.sin(angle),
      fromY = py - 244 * scale * Math.cos(angle);
    const d = 'M' + fromX + ' ' + fromY + 'Q' + (fromX - 44) + ' ' + (fromY + 88) + ' 326 ' + (level + 24);
    stroke(c, d, f.flesh + 'dc', 19);
    stroke(c, d, '#fff5ceae', 6);
  }
  c.save();
  c.clip(new Path2D('M158 80H468L468 305L437 744Q429 776 311 776Q195 776 188 744L158 300Z'));
  if (fill > 0) {
    const grad = stops(c.createLinearGradient(0, level, 0, 789), [f.base, f.flesh, f.pack]);
    c.fillStyle = grad;
    c.fillRect(150, level, 336, 800 - level);
    oval(c, 311, level, 157, 24, '#fff1c4');
    oval(c, 311, level + 6, 150, 20, f.base + 'bc');
  }
  for (const [j, [x, y, r]] of [
    [252, 689, -0.15],
    [373, 672, 0.32],
    [286, 568, 0.52],
    [395, 534, -0.24],
    [225, 481, -0.3],
  ].entries()) {
    const k = clamp((t - j * 0.034) * 4.75);
    if (k === 0) continue;
    const pos = -90 + (y + 90) * gsap.parseEase('bounce.out')(k) - fill * (72 + j * 8);
    paintIce(c, x, pos, r + (1 - k) * 1.3);
  }
  if (fill > 0) {
    c.fillStyle = f.pack + '3a';
    c.fillRect(150, level, 330, 800 - level);
    for (let i = 0; i < 170; i++) {
      const tx = ((i * 89.72) % 288) + 162,
        ty = level + ((i * 37.47 + 1300 - 968 * t) % 405);
      const r = 1.6 + (i % 5);
      if (ty > 751 || ty < level + 10) continue;
      oval(c, tx, ty, r, r, '#fff3');
      c.lineWidth = 1.5;
      c.strokeStyle = '#fffb';
      c.stroke();
    }
  }
  c.restore();
  const belt = stops(c.createLinearGradient(160, 0, 470, 0), ['#fff9', '#fff1', '#fff0', '#fff2', '#fff7']);
  c.fillStyle = belt;
  c.fill(silhouette);
  stroke(c, 'M175 323L202 743M445 328L428 571', '#fffc', 9);
  stroke(c, 'M195 362L208 561M435 324L416 687', '#fff8', 4);
  stroke(c, 'M188 765Q308 810 435 762', '#fffd', 9);
  stroke(c, 'M154 302Q283 357 472 302', '#fffc', 7);
  if (logo.naturalWidth) {
    c.save();
    c.translate(313, 527);
    c.rotate(-0.143);
    c.drawImage(logo, -131, -48, 262, 96);
    c.restore();
  }
  const garnish = clamp((t - 0.73) * 4);
  if (garnish > 0 && fruit.naturalWidth) {
    const x = 181,
      y = 268 - (1 - ease(garnish)) * 466;
    c.save();
    c.translate(x, y);
    c.rotate(-0.33 + (1 - garnish) * 3);
    c.scale(0.88, 1);
    oval(c, 0, 0, 109, 109, f.skin);
    c.beginPath();
    c.arc(0, 0, 102, 0, TAU);
    c.clip();
    c.drawImage(fruit, -102, -102, 204, 204);
    c.restore();
    stroke(c, 'M178 ' + y + 'L178 ' + (y + 102), '#fff9', 4);
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU + 0.04 * t,
      x = 448 + 386 * Math.cos(a),
      y = 440 + 337 * Math.sin(a);
    const r = 6 + (i % 4) * 4;
    oval(c, x, y, r, r, '#fff6');
    c.lineWidth = 2;
    c.strokeStyle = '#fff';
    c.stroke();
    oval(c, x - r * 0.4, y - r * 0.4, r * 0.2, r * 0.18, 'white');
  }
}
export function createBar(flavours, reduced) {
  const c = document.querySelector('#bar').getContext('2d'),
    button = document.querySelector('.replay');
  const logo = document.querySelector('.brand img'),
    packs = [],
    cuts = [];
  let index = 0,
    started = false,
    tween,
    visible = false;
  async function play(force = false) {
    const f = flavours[index],
      n = index;
    packs[n] ??= picture('assets/images/pack-' + f.id + '.webp');
    cuts[n] ??= picture('assets/textures/cut-' + f.id + '.webp');
    await Promise.allSettled([packs[n].decode(), cuts[n].decode(), logo.decode()]);
    if (n !== index || !visible) return;
    const state = { progress: 0 };
    tween?.kill();
    const draw = () => render(c, state.progress, f, packs[n], cuts[n], logo);
    if (reduced && !force) {
      state.progress = 1;
      draw();
      return;
    }
    started = true;
    button.firstElementChild.textContent = 'Mix again';
    tween = gsap.to(state, { progress: 1, duration: reduced ? 1.8 : 3.25, ease: 'none', onUpdate: draw });
  }
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        if (tween && started) tween.resume();
        else play();
      } else tween?.pause();
    },
    { threshold: 0.18 },
  ).observe(c.canvas);
  button.onclick = () => play(true);
  return (n) => {
    index = n;
    started = false;
    if (visible) play();
  };
}
