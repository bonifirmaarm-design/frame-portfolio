import * as T from './vendor/three.module.min.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';

const clamp = T.MathUtils.clamp;
const meshes = new Map();
const matte = (color, roughness = 0.65, metalness = 0.05, extras = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, ...extras });
const group = (parent, x = 0, y = 0, z = 0) => {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};
// Batch fixed parts within each moving subassembly by material.
function part(parent, geometry, mat, x = 0, y = 0, z = 0) {
  const geom = geometry.index ? geometry.toNonIndexed() : geometry;
  geom.translate(x, y, z);
  if (!meshes.has(parent)) meshes.set(parent, new Map());
  const materials = meshes.get(parent);
  if (!materials.has(mat)) materials.set(mat, []);
  materials.get(mat).push(geom);
}
function assemble() {
  meshes.forEach((batch, parent) =>
    batch.forEach((geoms, material) => {
      parent.add(new T.Mesh(mergeGeometries(geoms), material));
      geoms.forEach((g) => g.dispose());
    }),
  );
  meshes.clear();
}
function map(size, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'), size);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}
function studioMap() {
  const env = map(512, (c, s) => {
    c.fillStyle = '#484541';
    c.fillRect(0, 0, s, s);
    c.fillStyle = '#1f1d1b';
    c.fillRect(0, s * 0.52, s, s);
    c.fillStyle = '#ded9ce';
    c.fillRect(0, 40, s, 100);
    c.fillStyle = '#ffffff';
    c.fillRect(12, 65, 136, 182);
    c.fillRect(352, 128, 64, 170);
    c.fillRect(236, 120, 23, 165);
    c.fillRect(0, 169, 512, 26);
  });
  env.mapping = T.EquirectangularReflectionMapping;
  return env;
}
function contact(parent, width, height, opacity, soft = false) {
  const texture = map(192, (c, s) => {
    const gradient = c.createRadialGradient(s / 2, s / 2, 1, s / 2, s / 2, s / 2);
    gradient.addColorStop(0, '#1f120aff');
    gradient.addColorStop(0.52, soft ? '#1f120a66' : '#1f120ae0');
    gradient.addColorStop(1, '#1f120a00');
    c.fillStyle = gradient;
    c.fillRect(0, 0, s, s);
  });
  const shadow = new T.Mesh(
    new T.PlaneGeometry(width, height),
    new T.MeshBasicMaterial({ map: texture, transparent: true, opacity, depthWrite: false }),
  );
  parent.add(shadow);
  return shadow;
}
export async function makeSpeaker(canvas, reduce) {
  const host = canvas.parentElement;
  const lite =
    navigator.deviceMemory <= 2 || navigator.hardwareConcurrency <= 2 || navigator.connection?.saveData;
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: !lite,
    powerPreference: 'low-power',
  });
  if (!context) throw new Error('WebGL2 unavailable');
  const deviceInfo = context.getExtension('WEBGL_debug_renderer_info');
  const software =
    deviceInfo &&
    /swiftshader|llvmpipe|software/i.test(context.getParameter(deviceInfo.UNMASKED_RENDERER_WEBGL));
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: !lite });
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(18, 1, 0.5, 90);
  camera.position.z = 23;
  const loader = new T.TextureLoader();
  const [grain, oakMap, ashMap] = await Promise.all(
    ['walnut', 'oak', 'ash'].map((n) => loader.loadAsync('./assets/textures/' + n + '.webp')),
  );
  for (const veneer of [grain, oakMap, ashMap]) {
    veneer.colorSpace = T.SRGBColorSpace;
    veneer.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  }
  let seed = 217719;
  function noise() {
    seed = (48271 * seed) % 2147483647;
    return seed / 2147483647;
  }
  // Short fibres and a fine random surface for the pressed paper.
  const paper = map(lite ? 256 : 512, (c, w) => {
    const data = c.createImageData(w, w);
    for (let i = 0; i < data.data.length; i += 4) {
      const v = 135 + 100 * noise();
      data.data.set([v, v, v, 255], i);
    }
    c.putImageData(data, 0, 0);
    c.lineWidth = 0.85;
    for (let i = 0; i < (w * w) / 7; i++) {
      const x = noise() * w,
        y = noise() * w,
        a = noise() * Math.PI * 2;
      c.strokeStyle = noise() < 0.65 ? '#30251d46' : '#ffe6c266';
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7);
      c.stroke();
    }
  });
  const machining = map(256, (c, w) => {
    c.fillStyle = '#bababa';
    c.fillRect(0, 0, w, w);
    for (let i = 0; i < w; i++) {
      c.fillStyle = noise() > 0.5 ? '#f8f6f6' : '#858585';
      c.fillRect(0, i, w, 1);
    }
  });
  const silk = map(256, (c, w) => {
    c.fillStyle = '#dbdbdb';
    c.fillRect(0, 0, w, w);
    c.fillStyle = '#403b36';
    for (let i = 0; i < w; i += 3) {
      c.fillRect(i, 0, 1, w);
      c.fillRect(0, i, w, 1);
    }
  });
  silk.wrapS = silk.wrapT = machining.wrapS = machining.wrapT = T.RepeatWrapping;
  silk.repeat.set(5, 1.3);
  machining.repeat.set(1, 2);
  const oak = { value: 0 },
    ash = { value: 0 };
  const wood = matte(0xfaf3ec, 0.48, 0.015, { map: grain, bumpMap: grain, bumpScale: 0.036 });
  wood.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uOak: oak,
      uAsh: ash,
      uOakMap: { value: oakMap },
      uAshMap: { value: ashMap },
    });
    shader.fragmentShader =
      'uniform float uOak;uniform float uAsh;uniform sampler2D uOakMap;uniform sampler2D uAshMap;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec3 figure=diffuseColor.rgb;
      figure=mix(figure,texture2D(uOakMap,vMapUv).rgb,uOak);
      figure=mix(figure,texture2D(uAshMap,vMapUv).rgb*.71,uAsh);
      diffuseColor.rgb=figure;
    `,
      );
  };
  const black = matte(0x282729, 0.34, 0.51, { roughnessMap: machining }),
    graphite = matte(0x9d9792, 0.43, 0.87, { roughnessMap: machining }),
    rubber = matte(0x292827, 0.52, 0.06),
    bevel = matte(0xccc6b6, 0.28, 0.88),
    darkest = matte(0x070606, 0.91, 0),
    gold = matte(0xde9755, 0.35, 0.85, { roughnessMap: machining }),
    fibre = matte(0x40403f, 0.79, 0.02, { map: paper, bumpMap: paper, bumpScale: 0.025 }),
    dome = matte(0x343333, 0.4, 0.14, { map: silk, bumpMap: silk, bumpScale: 0.027 });
  const box = (g, w, h, d, m, x, y, z, r = 0.018) =>
    part(g, new RoundedBoxGeometry(w, h, d, 3, r), m, x, y, z);
  const lathe = (g, p, m, x = 0, y = 0, z = 0, n = lite ? 64 : 112) =>
    part(
      g,
      new T.LatheGeometry(
        p.reverse().map(([a, b]) => new T.Vector2(a, b)),
        n,
      ).rotateX(Math.PI / 2),
      m,
      x,
      y,
      z,
    );
  const disk = (g, r, d, m, x, y, z, n) =>
    lathe(
      g,
      [
        [0, d],
        [r, d],
        [r, 0],
        [0, 0],
      ],
      m,
      x,
      y,
      z,
      n,
    );
  const roll = (g, r, t, m, z, a = 10) => part(g, new T.TorusGeometry(r, t, a, lite ? 64 : 112), m, 0, 0, z);
  const table = group(scene),
    speaker = group(table),
    shell = group(speaker),
    baffle = group(speaker, 0, 0, 1.34);
  box(shell, 2.64, 4.58, 2.67, wood, 0, 0, -0.045, 0.082);
  box(shell, 2.6, 4.54, 0.06, darkest, 0, 0, 1.295, 0.027);
  box(baffle, 2.64, 4.58, 0.22, wood, 0, 0, 0.074, 0.073);
  for (const x of [-1.03, 1.03])
    for (const z of [-1, 1]) {
      part(shell, new T.CylinderGeometry(0.173, 0.15, 0.095, 36), rubber, x, -2.332, z);
      const foot = contact(table, 0.97, 0.56, 0.65, true);
      foot.rotation.x = -Math.PI / 2;
      foot.position.set(x, -2.384, z);
    }
  const rear = group(shell, 0, -1.15, -1.378);
  rear.rotation.y = Math.PI;
  box(rear, 1.5, 1.5, 0.04, black, 0, 0, 0);
  for (const x of [-0.35, 0.35]) {
    disk(rear, 0.16, 0.07, x < 0 ? rubber : matte(0xbd310d), x, -0.39, 0.02);
    disk(rear, 0.11, 0.14, gold, x, -0.39, 0.09, 8);
    disk(rear, 0.052, 0.01, darkest, x, -0.39, 0.23);
  }
  const stamp = map(512, (c, s) => {
    c.fillStyle = '#d5cec2';
    c.font = '900 96px Arial';
    c.textAlign = 'center';
    c.fillText('VOHN', s / 2, 280);
    c.font = '34px Arial';
    c.fillText('FORMA 01    /    8 Ω', s / 2, 338);
  });
  const badge = new T.MeshBasicMaterial({ map: stamp, transparent: true, depthWrite: false });
  part(rear, new T.PlaneGeometry(0.96, 0.96), badge, 0, 0.32, 0.024);
  box(baffle, 0.58, 0.15, 0.029, black, 0, -1.96, 0.188, 0.014);
  part(baffle, new T.PlaneGeometry(0.525, 0.525), badge, 0, -1.944, 0.204);
  const excursion = { value: 0 };
  const parts = [];
  let membrane;
  for (const bass of [true, false]) {
    const radius = bass ? 1.044 : 0.716,
      y = bass ? -0.647 : 1.168;
    const chassis = group(speaker, 0, y, 1.518);
    const driver = group(speaker, 0, y, 1.518);
    parts.push({ chassis, driver });
    const hole = group(baffle, 0, y, 0.186);
    disk(hole, radius * 0.92, 0.002, darkest, 0, 0, 0);
    const shade = contact(hole, radius * 2.35, radius * 2.35, 0.83);
    shade.position.set(0.017, -0.036, 0.003);
    for (const g of [driver, chassis]) g.scale.setScalar(radius);
    // Motor, voice coil and vented basket
    disk(chassis, 0.53, 0.29, graphite, 0, 0, -0.75);
    disk(chassis, 0.54, 0.04, bevel, 0, 0, -0.49);
    disk(chassis, 0.54, 0.055, black, 0, 0, -0.775);
    disk(chassis, 0.3, 0.31, gold, 0, 0, -0.445);
    for (let i = 0; i < 8; i++) {
      const bar = new T.BoxGeometry(0.145, 0.065, 0.51)
        .rotateX(-0.82)
        .translate(0, 0.676, -0.257)
        .rotateZ((i * Math.PI) / 4);
      part(chassis, bar, black);
    }
    lathe(
      chassis,
      [
        [0.795, 0.022],
        [0.81, 0.062],
        [0.952, 0.062],
        [0.984, 0.057],
        [1, 0.04],
        [1, -0.068],
        [0.88, -0.069],
        [0.795, 0.022],
      ],
      black,
    );
    roll(chassis, 0.971, 0.008, graphite, 0.063, 5);
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI * i) / 3 + Math.PI / 6;
      const x = 0.893 * Math.sin(angle),
        y = 0.893 * Math.cos(angle);
      disk(chassis, 0.053, 0.009, darkest, x, y, 0.062, 18);
      disk(chassis, 0.043, 0.012, graphite, x, y, 0.065, 18);
      disk(chassis, 0.022, 0.003, darkest, x, y, 0.077, 6);
    }
    if (bass) {
      membrane = group(driver);
      // The centre of the driver follows the coil. Flex the rubber at the fixed rim.
      rubber.onBeforeCompile = (shader) => {
        shader.uniforms.excursion = excursion;
        shader.vertexShader =
          'uniform float excursion;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `
          #include <begin_vertex>
          if(length(position.xy)>.6 && length(position.xy)<.86)transformed.z+=excursion*(1.-smoothstep(.68,.84,length(position.xy)));
        `,
          );
      };
      for (let j = 0; j < 13; j++) roll(chassis, 0.302, 0.008, gold, -0.405 + 0.017 * j, 5);
      for (let j = 0; j < 3; j++) roll(chassis, 0.533, 0.012, graphite, -0.666 + 0.055 * j, 6);

      const fibred = [
        [0, 0.025],
        [0.314, 0.025],
        [0.352, 0.027],
        [0.514, 0.039],
        [0.656, 0.069],
        [0.735, 0.095],
      ];
      lathe(membrane, fibred, fibre);
      lathe(
        driver,
        [
          [0.66, 0.067],
          [0.69, 0.105],
          [0.709, 0.145],
          [0.735, 0.166],
          [0.751, 0.17],
          [0.78, 0.16],
          [0.802, 0.136],
          [0.822, 0.095],
          [0.838, 0.05],
          [0.858, 0.05],
        ],
        rubber,
      );
      lathe(
        membrane,
        [
          [0, 0.165],
          [0.086, 0.16],
          [0.16, 0.145],
          [0.218, 0.124],
          [0.262, 0.098],
          [0.302, 0.067],
          [0.339, 0.026],
          [0.352, 0.02],
        ],
        dome,
      );
      roll(membrane, 0.351, 0.012, black, 0.029);
      roll(driver, 0.834, 0.009, darkest, 0.063);
    } else {
      lathe(
        driver,
        [
          [0.22, 0.04],
          [0.283, 0.048],
          [0.405, 0.051],
          [0.535, 0.062],
          [0.665, 0.079],
          [0.764, 0.104],
          [0.805, 0.11],
          [0.834, 0.095],
          [0.848, 0.048],
        ],
        black,
      );
      roll(driver, 0.797, 0.009, graphite, 0.108);
      roll(driver, 0.325, 0.013, gold, 0.058);
      roll(driver, 0.269, 0.038, rubber, 0.062);
      lathe(
        driver,
        [
          [0, 0.194],
          [0.064, 0.189],
          [0.118, 0.176],
          [0.154, 0.154],
          [0.18, 0.13],
          [0.217, 0.088],
          [0.245, 0.04],
        ],
        dome,
      );
    }
  }
  assemble();
  // A low-contrast reflected image falls away in the honed limestone.
  const sheen = group(table, 0, -2.39, 0);
  const bounce = matte(0xa08263, 0.86, 0.01, {
    map: grain,
    transparent: true,
    opacity: 0.115,
    depthWrite: false,
  });
  bounce.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying float distanceToStone;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n distanceToStone=position.y+1.;',
      );
    s.fragmentShader =
      'varying float distanceToStone;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        'diffuseColor.a*=1.-smoothstep(0.,1.24,distanceToStone);\n#include <opaque_fragment>',
      );
  };
  const image = new T.Mesh(new RoundedBoxGeometry(2.62, 2, 2.83, 2, 0.08), bounce);
  image.scale.y = -1;
  image.position.y = -1;
  sheen.add(image);
  const floor = contact(table, 5.24, 4.42, 0.9);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2.395;
  const spot = contact(scene, 8.6, 2.38, 0.33, true);
  spot.rotation.x = -1.24;
  spot.position.set(0.5, -2.52, -0.3);
  const cast = contact(scene, 15, 3.58, 0.55, true);
  cast.rotation.x = -1.27;
  cast.position.set(3.42, -2.53, -1);
  scene.environment = studioMap();
  scene.environmentIntensity = 0.64;
  const lamp = (x, y, z, power, color) => {
    const light = new T.DirectionalLight(color, power);
    light.position.set(x, y, z);
    scene.add(light);
  };
  lamp(-5, 6, 3.3, 2.98, 0xfff4e3);
  lamp(2, 4, -4, 1.72, 0xffe6cb);
  lamp(-2, -0.8, 2, 0.22, 0xffe3c8);
  let progress = 0,
    angle = 0,
    hover = 0,
    lift = 0,
    scroll = 0,
    closed = false,
    embedded = true,
    width = 0,
    height = 0;
  let dragging = false,
    ticking = false,
    shown = 0;
  const state = { a: reduce ? -0.53 : -0.88, b: 0.225, t: 0, oak: 0, ash: 0 };
  const target = { a: -0.53, b: 0.19, t: 0, oak: 0, ash: 0 };
  let previous = performance.now(),
    drive = 0;
  let previousSpecies = grain;
  const blend = T.MathUtils.lerp;
  const axis = new T.Vector3();
  const smooth = (min, max) => T.MathUtils.smoothstep(scroll, min, max);
  function render(now) {
    const dt = clamp(now - previous, 12, 250);
    previous = now;
    ticking = false;
    if (!embedded || document.hidden) return;
    const narrow = matchMedia('(max-aspect-ratio:9/10),(max-width:760px) and (max-aspect-ratio:6/5)').matches;
    const a = width / height;
    const push = smooth(0.08, 0.84),
      pull = smooth(1.12, 1.76),
      line = smooth(2.34, 2.99);
    const closeUp = push - pull;
    const explode = closed ? 0 : smooth(1.36, 2.04) * (1 - line);
    target.t = explode;
    target.a = (-0.52 + (hover + angle) * (1 - push) - 0.076 * closeUp - 0.59 * explode) * (1 - line);
    target.b = (0.156 + lift * (1 - push) + 0.128 * closeUp - 0.066 * explode) * (1 - line);
    let more = false;
    for (const k in state) {
      const delta = target[k] - state[k];
      const factor = reduce ? 1 : 1 - Math.exp(-dt / (dragging ? 36 : 78));
      if (Math.abs(delta) > 0.001 && factor !== 1) {
        state[k] += delta * factor;
        more = true;
      } else state[k] = target[k];
    }
    const t = state.t;
    oak.value = state.oak;
    ash.value = state.ash;
    const species = oak.value > 0.5 ? oakMap : ash.value > 0.5 ? ashMap : grain;
    if (species !== previousSpecies) {
      wood.bumpMap = species;
      bounce.map = species;
      previousSpecies = species;
      wood.bumpScale = species === oakMap ? 0.028 : species === ashMap ? 0.14 : 0.036;
    }
    table.rotation.set(state.b, state.a, -0.13 * closeUp);
    baffle.position.z = 1.34 + 0.98 * (1 - (1 - t) ** 1.55);
    parts.forEach(({ chassis, driver }, i) => {
      chassis.position.z = 1.518 + t * (2.45 + i * 0.14);
      driver.position.z = 1.518 + t ** 1.18 * (3.92 + i * 0.22);
    });
    membrane.position.z = drive;
    excursion.value = drive;
    const fade = (1 - push) * (1 - t) * (1 - line);
    sheen.visible = fade > 0.01;
    bounce.opacity = 0.075 * fade;
    floor.material.opacity = 0.93 * fade;
    spot.material.opacity = 0.48 * fade;
    cast.material.opacity = 0.53 * fade;
    // The projected centre travels independently from the lens. During the
    // closest pass the optical axis meets the centre of the paper driver.
    axis.set(0, -0.647, 1.55).applyEuler(table.rotation);
    table.position.copy(axis).multiplyScalar(-closeUp);
    table.position.x += 1.74 * t;
    const hero = narrow ? Math.max(10.98, 5.45 / a) : Math.max(7.43, 11.98 / a);
    const near = narrow ? 3.91 : Math.max(1.72, 2.27 / a);
    const back = narrow ? Math.max(12.58, 9.12 / a) : Math.max(8.06, 13.63 / a);
    const final = narrow ? 13.02 : Math.max(5.96, 9.76 / a);
    const frame = blend(blend(blend(hero, near, push), back, pull), final, line);
    const x = blend(
      blend(blend(narrow ? 0.515 : 0.641, narrow ? 0.51 : 0.745, push), narrow ? 0.5 : 0.653, pull),
      narrow ? 0.5 : 0.27,
      line,
    );
    const y = blend(
      blend(blend(narrow ? 0.516 : 0.493, narrow ? 0.601 : 0.485, push), narrow ? 0.612 : 0.48, pull),
      narrow ? 0.23 : 0.5,
      line,
    );
    camera.position.z = 23 + line * 35;
    camera.fov = (360 / Math.PI) * Math.atan(frame / (2 * camera.position.z));
    camera.far = 90;
    camera.aspect = a;
    camera.setViewOffset(width, height, (0.5 - x) * width, (0.5 - y) * height, width, height);
    renderer.render(scene, camera);
    if (!shown) {
      host.classList.add('live');
      shown = 1;
    }
    if (more) request();
  }
  function request() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(render);
    }
  }
  function resize() {
    width = Math.max(1, host.clientWidth);
    height = Math.max(1, host.clientHeight);
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, lite || software ? 1 : 1.8, Math.sqrt(2300000 / width / height)),
    );
    renderer.setSize(width, height, false);
    request();
  }
  let startX, startY;
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    startX = progress = e.clientX;
    startY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  // Keep the finish buttons responsive immediately after rotating the speaker.
  canvas.addEventListener('touchmove', (e) => {
    if (!dragging || !e.cancelable || e.touches.length !== 1) return;
    const finger = e.touches[0];
    if (Math.abs(finger.clientX - startX) > Math.abs(finger.clientY - startY) * 1.5)
      e.preventDefault();
  }, { passive: false });
  canvas.addEventListener('pointermove', (e) => {
    if (dragging) {
      angle += ((e.clientX - progress) * 5.35) / width;
      if (Math.abs(angle) > Math.PI) {
        const turn = 2 * Math.PI * Math.sign(angle);
        angle -= turn;
        state.a -= turn * (1 - target.t);
      }
      progress = e.clientX;
    } else if (!reduce && e.pointerType === 'mouse') {
      hover = (e.offsetX / width - 0.63) * 0.193;
      lift = (e.offsetY / height - 0.5) * 0.106;
    }
    request();
  });
  canvas.addEventListener('pointerleave', () => {
    hover = lift = 0;
    request();
  });
  canvas.addEventListener('lostpointercapture', () => {
    dragging = false;
    request();
  });
  canvas.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) return;
    e.preventDefault();
    angle = e.key === 'Home' ? 0 : angle + (e.key === 'ArrowLeft' ? -0.42 : 0.42);
    request();
  });
  canvas.addEventListener('webglcontextlost', () => {
    host.classList.remove('live');
    document.body.classList.add('still');
  });
  new IntersectionObserver(([entry]) => {
    embedded = entry.isIntersecting;
    request();
  }).observe(host);
  new ResizeObserver(resize).observe(host);
  document.addEventListener('visibilitychange', request);
  resize();
  return {
    finish(id) {
      target.ash = +(id === 'ash');
      target.oak = +(id === 'oak');
      request();
    },
    explode(amount) {
      scroll = clamp(amount, 0, 3.4);
      if (scroll > 0.85) angle = 0;
      request();
    },
    sound(value) {
      drive = value;
      request();
    },
    close(value) {
      closed = value;
      angle = 0;
      request();
    },
  };
}
