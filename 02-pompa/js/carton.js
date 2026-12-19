import * as T from './vendor/three.module.min.js';
import { studio, printCan, texture, mesh, metal, surface } from './scene.js';

function board(logo, side) {
  const c = surface(side ? 1080 : 1440, 440);
  const w = c.canvas.width;
  c.fillStyle = side ? '#f44158' : '#ff829c';
  c.fillRect(0, 0, w, 440);
  c.fillStyle = side ? '#fe8537' : '#ff536e';
  for (let i = 0; i < 26; i++) {
    const a = (2 * Math.PI * i) / 26;
    c.beginPath();
    c.moveTo(w / 2, 220);
    c.lineTo(w / 2 + w * Math.cos(a), 220 + w * Math.sin(a));
    c.lineTo(w / 2 + w * Math.cos(a + 0.13), 220 + w * Math.sin(a + 0.13));
    c.fill();
  }
  c.save();
  c.translate(w * 0.5, 218);
  c.rotate(-0.05);
  c.drawImage(logo, -342, -122, 684, 244);
  c.restore();
  c.textAlign = 'center';
  c.fillStyle = '#5e1432';
  c.font = '900 29px Outfit';
  c.fillText(side ? 'PRESSED IN VALENCIA' : 'SPARKLING FRUIT SODA', w / 2, 398);
  if (!side) {
    c.fillStyle = '#fff3c9';
    for (const x of [190, w - 190]) {
      c.beginPath();
      for (let i = 0; i < 36; i++) {
        const a = (i / 18) * Math.PI,
          r = i % 2 ? 108 : 125;
        c.lineTo(x + r * Math.cos(a), 207 + r * Math.sin(a));
      }
      c.closePath();
      c.fill();
    }
    c.fillStyle = '#5e1432';
    c.font = '68px Bowlby';
    c.fillText('12×', 190, 220);
    c.font = '900 36px Outfit';
    c.fillText('330 ML', 190, 265);
    c.lineWidth = 18;
    c.lineCap = 'round';
    c.strokeStyle = '#5e1432';
    c.beginPath();
    c.arc(w - 190, 201, 60, 0.19, Math.PI - 0.19);
    c.stroke();
    for (const x of [w - 212, w - 168]) {
      c.beginPath();
      c.moveTo(x, 164);
      c.lineTo(x, 188);
      c.stroke();
    }
  }
  const shade = c.createLinearGradient(0, 0, 0, 440);
  shade.addColorStop(0, '#fffa');
  shade.addColorStop(0.025, '#0000');
  shade.addColorStop(0.8, '#0000');
  shade.addColorStop(1, '#60032d3f');
  c.fillStyle = shade;
  c.fillRect(0, 0, w, 440);
  return new T.MeshStandardMaterial({ map: texture(c), roughness: 0.78, envMapIntensity: 0.35 });
}
function canSet(flavours, logo, root) {
  const mats = flavours.map((f) => {
    const label = printCan(f, logo);
    const c = label.image.getContext('2d');
    const shade = c.createLinearGradient(0, 0, 0, 1200);
    shade.addColorStop(0, '#3e021900');
    shade.addColorStop(0.31, '#41051e12');
    shade.addColorStop(0.61, '#33091a90');
    shade.addColorStop(1, '#220213cc');
    c.fillStyle = shade;
    c.fillRect(0, 0, 1800, 1200);
    return new T.MeshStandardMaterial({
      map: label,
      roughness: 0.31,
      metalness: 0.1,
      envMapIntensity: 0.48,
    });
  });
  const body = new T.LatheGeometry(
    [
      [0.73, -1.62],
      [0.76, -1.5],
      [0.76, 1.31],
      [0.744, 1.39],
      [0.645, 1.55],
      [0.63, 1.62],
    ].map(([x, y]) => new T.Vector2(x, y)),
    44,
    -Math.PI,
  );
  const { uv, position } = body.attributes;
  for (let i = 0; i < uv.count; i++) uv.setY(i, (position.getY(i) + 1.62) / 3.24);
  const rim = new T.TorusGeometry(0.637, 0.043, 8, 46),
    cap = new T.CylinderGeometry(0.627, 0.627, 0.04, 48);
  const tab = new T.TorusGeometry(0.116, 0.046, 8, 18),
    latch = new T.CylinderGeometry(0.17, 0.151, 0.02, 20);
  const light = metal(0xe4e1da, 0.21),
    steel = metal(0xbaada4, 0.28, 0.7),
    dark = metal(0x928681, 0.32);
  const relief = new T.TorusGeometry(0.509, 0.024, 6, 40);
  return Array.from({ length: 12 }, (_, i) => {
    const g = new T.Group();
    root.add(g);
    g.visible = false;
    const label = mesh(g, body, mats[0]);
    g.position.set(((i % 4) - 1.5) * 1.62, 1.68, (Math.floor(i / 4) - 1) * 1.62);
    g.rotation.y = 0.27 + Math.cos(i * 1.77) * 0.28;
    mesh(g, rim, light, 0, 1.62).rotation.x = Math.PI / 2;
    mesh(g, cap, steel, 0, 1.58);
    mesh(g, relief, light, 0, 1.598).rotation.x = Math.PI / 2;
    mesh(g, latch, dark, 0, 1.597, 0.25);
    const pull = mesh(g, tab, light, 0, 1.637, -0.12);
    pull.rotation.x = Math.PI / 2;
    pull.scale.y = 1.65;
    return { g, label, mats, type: -1 };
  });
}
async function assemble(canvas, reduced, flavours) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!gl) throw Error('WebGL unavailable');
  const render = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-5, 5, 4, -4, 0.1, 80);
  scene.environment = studio();
  const lamp = new T.DirectionalLight('#fff8e9', 2.52);
  lamp.position.set(-5, 8, 5);
  scene.add(lamp);
  scene.add(new T.HemisphereLight('#fff', '#ff897e', 1.04));
  camera.position.set(0, 13, 16);
  camera.lookAt(0, 0, 0);
  const root = new T.Group();
  scene.add(root);
  root.position.y = -1.64;
  root.rotation.y = 0.33;
  const logo = document.querySelector('.brand img');
  await Promise.all([
    logo.decode(),
    document.fonts.load('40px Bowlby'),
    document.fonts.load('800 24px Outfit'),
  ]);
  const front = board(logo, false),
    side = board(logo, true),
    brown = metal(0xbd7651, 0.97, 0),
    edge = metal(0xffcca2, 0.72, 0),
    inside = metal(0x773e30, 0.9, 0);
  function wall(x, z, w, h, ang, outside) {
    const group = new T.Group();
    root.add(group);
    group.position.set(x, 0, z);
    group.rotation.y = ang;
    mesh(group, new T.BoxGeometry(w, h, 0.115), [brown, brown, edge, brown, outside, inside], 0, h / 2);
    mesh(group, new T.BoxGeometry(w, 0.045, 0.147), edge, 0, h);
  }
  wall(0, 2.52, 6.84, 1.93, 0, front);
  wall(0, -2.52, 6.84, 1.93, Math.PI, front);
  for (const sign of [-1, 1]) wall(sign * 3.35, 0, 4.96, 1.93, (sign * Math.PI) / 2, side);
  mesh(root, new T.BoxGeometry(6.7, 0.1, 5), inside);
  for (let i = -1; i <= 1; i++) mesh(root, new T.BoxGeometry(0.038, 1.45, 4.98), brown, i * 1.62, 0.73, 0);
  for (const i of [-1, 1]) mesh(root, new T.BoxGeometry(6.7, 1.45, 0.038), brown, 0, 0.73, i * 0.81);
  const cans = canSet(flavours, logo, root),
    holder = canvas.parentElement;
  let frame = 0,
    insideView = true;
  function paint() {
    if (!frame && insideView)
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!insideView) return;
        render.render(scene, camera);
        holder.classList.add('live');
      });
  }
  function size() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const span = Math.max(8.65, (7.8 * w) / h);
    camera.right = span / 2;
    camera.left = -span / 2;
    camera.top = (span * h) / w / 2;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    render.setPixelRatio(Math.min(1.7, devicePixelRatio));
    render.setSize(w, h, false);
    paint();
  }
  size();
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(
    ([entry]) => {
      insideView = entry.isIntersecting && !canvas.hidden;
      paint();
    },
    { rootMargin: '160px' },
  ).observe(canvas);
  canvas.addEventListener('webglcontextlost', () => {
    insideView = false;
    canvas.hidden = true;
    holder.classList.remove('live');
  });
  let down;
  canvas.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, rot: root.rotation.y };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('lostpointercapture', () => (down = null));
  canvas.addEventListener('pointermove', (e) => {
    if (!down) return;
    root.rotation.y = down.rot + ((e.clientX - down.x) * 4.5) / canvas.clientWidth;
    paint();
  });
  return (types) => {
    for (const [j, item] of cans.entries()) {
      const type = types[j],
        { g, label, mats } = item;
      if (type === item.type) continue;
      item.type = type;
      gsap.killTweensOf([g.position, g.rotation, g.scale]);
      // The back row projects higher in the tilted camera. Keep the
      // launch point for each can inside the field of view as the box turns.
      const distance = Math.cos(root.rotation.y) * g.position.z - Math.sin(root.rotation.y) * g.position.x;
      const lift = 3.82 + 0.69 * distance;
      if (type < 0) {
        if (reduced) g.visible = false;
        else {
          gsap.to(g.scale, {
            x: 0.001,
            y: 0.001,
            z: 0.001,
            duration: 0.32,
            delay: j * 0.014,
            ease: 'power2.in',
            onUpdate: paint,
          });
          gsap.to(g.position, {
            y: lift,
            delay: j * 0.014,
            duration: 0.32,
            ease: 'power2.in',
            onUpdate: paint,
            onComplete() {
              g.visible = false;
              paint();
            },
          });
        }
      } else {
        g.visible = true;
        label.material = mats[type];
        if (reduced) g.position.y = 1.68;
        else {
          gsap.fromTo(
            g.scale,
            { x: 0.001, y: 0.001, z: 0.001 },
            { x: 1, y: 1, z: 1, duration: 0.23, delay: j * 0.042, ease: 'power2.out', onUpdate: paint },
          );
          gsap.fromTo(
            g.position,
            { y: lift },
            { y: 1.68, duration: 0.59, delay: j * 0.042, ease: 'bounce.out', onUpdate: paint },
          );
          gsap.fromTo(
            g.rotation,
            { z: -0.21 },
            { z: 0, duration: 0.47, delay: j * 0.042, ease: 'power2.out', onUpdate: paint },
          );
        }
      }
    }
    paint();
  };
}
export function createCase(flavours, reduced) {
  const canvas = document.querySelector('#carton'),
    standby = document.querySelector('.standby');
  const types = Array(12).fill(-1);
  let fill;
  const observer = new IntersectionObserver(
    async ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      try {
        fill = await assemble(canvas, reduced, flavours);
        fill(types);
      } catch {
        canvas.hidden = true;
      }
    },
    { rootMargin: '500px' },
  );
  observer.observe(canvas);
  return (count) => {
    const remaining = [...count];
    for (let i = 0; i < 12; i++) {
      const n = types[i];
      if (n > -1 && remaining[n]) remaining[n]--;
      else types[i] = -1;
    }
    for (let i = 0; i < 12; i++)
      if (types[i] < 0) {
        const n = remaining.findIndex((x) => x > 0);
        if (n > -1) {
          types[i] = n;
          remaining[n]--;
        }
      }
    standby.innerHTML = types
      .map((i) =>
        i < 0
          ? '<i></i>'
          : '<i style="background-image:url(assets/images/pack-' + flavours[i].id + '.webp)"></i>',
      )
      .join('');
    fill?.(types);
  };
}
