import * as T from './vendor/three.module.min.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';

// All dimensions follow the conceptual plan, in metres. The bath is open to the sky.
function study() {
  const structure = new T.Group(),
    roof = new T.Group();
  const batches = new Map(),
    parts = [];
  function add(tone, shape, x, y, z, top = false) {
    const key = tone + (top ? '-roof' : '');
    if (!batches.has(key)) batches.set(key, { tone, top, geometry: [] });
    const triangles = shape.index ? shape.toNonIndexed() : shape;
    batches.get(key).geometry.push(triangles.translate(x, y, z));
  }
  function box(tone, x, z, w, d, y, h, top = false) {
    add(tone, new T.BoxGeometry(w, h, d), x + w / 2, y + h / 2, z + d / 2, top);
  }
  const stone = 0xd5c4a9,
    cap = 0xf3eddb,
    oak = 0x9b6946,
    iron = 0x423e37,
    glass = 0x9bb7b5,
    sheet = 0xe6d7bd,
    water = 0x659898;
  // Base and coursed stone paving. The pool is inset.
  box(0xc5b79e, -1.7, -1.6, 21.5, 19, -0.68, 0.46);
  box(stone, -1.58, -1.48, 21.26, 18.76, -0.22, 0.13);
  box(sheet, 0, 0, 18, 6, -0.1, 0.1);
  box(sheet, 0, 6, 6, 10, -0.1, 0.1);
  for (let row = 0; row < 17; row++)
    for (let col = -1; col < 19; col++) {
      if (col >= 7 && col < 17 && row >= 9 && row < 12) continue;
      if (col >= 0 && col < (row < 6 ? 18 : row < 16 ? 6 : 0)) continue;
      box((row * 19 + col) % 5 === 0 ? 0xd4c4a8 : 0xe1d1b6, col, row, 0.994, 0.994, -0.09, 0.088);
    }
  box(water, 7, 9, 10, 3, -0.17, 0.145);
  for (let i = 0; i < 5; i++) box(0x84b0af, 7 + 0.27 * i, 9, 0.267, 3, -0.06, 0.023 - 0.003 * i);
  // Outer walls and service partitions
  const wall = (x, z, w, d, m = stone) => box(m, x, z, w, d, 0, 2.95);
  wall(0, 0, 18, 0.24);
  wall(0, 0.24, 0.25, 15.76);
  wall(17.76, 0.24, 0.24, 5.76);
  wall(16.55, 5.77, 1.21, 0.23);
  wall(0.24, 15.76, 1.95, 0.24);
  wall(0.25, 5.82, 5.75, 0.18);
  wall(5.8, 5.99, 0.2, 1.35);
  wall(0.25, 9.82, 4.52, 0.18);
  wall(3.84, 6, 0.16, 2.42);
  wall(3.84, 9.57, 0.16, 0.25);
  wall(5.78, 14.7, 0.22, 1.3);
  wall(8.82, 0, 0.18, 2.55, oak);
  wall(5.8, 9.53, 0.2, 0.77);
  wall(0.25, 10, 2.92, 0.39, oak);
  // Full-height sliding windows with slim bronze rails
  function windows(x, z, length, n, depth = false) {
    function rail(offset, width, y, h, tone) {
      box(
        tone,
        x + (depth ? 0 : offset),
        z + (depth ? offset : 0),
        depth ? 0.075 : width,
        depth ? width : 0.075,
        y,
        h,
      );
    }
    rail(0, length, 0, 0.085, iron);
    rail(0, length, 2.85, 0.1, iron);
    for (let i = 0; i < n; i++) {
      const a = length / n;
      rail(i * a, 0.055, 0.085, 2.765, iron);
      rail(i * a + 0.055, a - 0.055, 0.085, 2.765, glass);
    }
    rail(length, 0.055, 0, 2.94, iron);
  }
  windows(6, 5.85, 10.55, 6);
  windows(5.86, 7.34, 2.19, 2, true);
  windows(5.86, 10.3, 4.4, 3, true);
  windows(2.19, 15.85, 3.54, 2);
  // Oak louvres and columns along the courtyard.
  for (let i = 0; i < 12; i++) box(oak, 6.11 + i * 0.116, 6, 0.053, 0.18, 0, 2.94);
  for (const x of [6.68, 16.9]) box(stone, x, 6.92, 0.37, 0.45, 0, 2.94);
  for (let z = 11.8; z < 15.9; z += 0.18) box(oak, 6.2, z, 0.17, 0.069, 0, 2.94);
  // Roof in four joined slabs leaving the bath lightwell.
  function slab(x, z, w, d) {
    box(stone, x, z, w, d, 2.94, 0.5, true);
    box(cap, x + 0.15, z + 0.16, w - 0.3, d - 0.31, 3.44, 0.07, true);
  }
  slab(-0.36, -0.45, 18.89, 6.67);
  slab(3.72, 6.22, 3.57, 3.41);
  slab(-0.36, 6.22, 1.08, 3.41);
  slab(-0.36, 9.63, 7.65, 6.76);
  slab(7.29, 6.22, 11.24, 1.41);
  box(stone, 1, 1.1, 1.38, 0.71, 3.51, 0.59, true);
  box(iron, 1.2, 1.23, 0.99, 0.43, 4.1, 0.04, true);
  box(stone, 16.44, 0.71, 0.86, 0.54, 3.51, 0.29, true);
  // Joinery, furniture and banquette
  box(oak, 0.33, 0.31, 7.9, 0.78, 0, 2.56);
  box(sheet, 1.44, 2.15, 5.3, 1.2, 0, 0.93);
  box(cap, 1.43, 2.15, 5.32, 1.2, 0.93, 0.055);
  box(iron, 4, 2.42, 0.83, 0.5, 0.985, 0.01);
  box(oak, 9, 0.26, 8.5, 0.17, 0, 2.89);
  box(0xc5ac8e, 11, 0.62, 5.3, 1.57, 0, 0.37);
  box(cap, 11, 0.62, 5.3, 0.52, 0.37, 0.53);
  for (let i = 0; i < 4; i++) box(cap, 11 + i * 1.325, 1.17, 1.31, 1.02, 0.37, 0.19);
  box(oak, 11.5, 2.97, 2.76, 0.88, 0, 0.41);
  box(oak, 1.11, 4.28, 3.3, 1, 0, 0.8);
  for (let i = 0; i < 3; i++) for (const d of [3.71, 5.37]) box(iron, 1.3 + i * 1.12, d, 0.45, 0.43, 0, 0.49);
  box(oak, 0.38, 11.83, 2.48, 2.2, 0, 0.37);
  box(cap, 0.39, 11.85, 2.45, 2.16, 0.37, 0.33);
  for (let i = 0; i < 2; i++) box(0xfffbf0, 0.55, 12 + i * 0.97, 0.44, 0.89, 0.7, 0.21);
  box(sheet, 0.39, 6.21, 0.64, 2.31, 0, 0.87);
  add(cap, new T.CylinderGeometry(0.66, 0.49, 0.5, 20).scale(1.41, 1, 1), 2.52, 0.25, 8.55);
  for (let x = 10; x < 15; x += 2.1) {
    box(oak, x, 12.76, 1.22, 2.37, 0, 0.17);
    box(cap, x + 0.02, 12.81, 1.18, 2.29, 0.17, 0.12);
    add(cap, new T.BoxGeometry(1.18, 0.11, 0.82).rotateX(-0.42), x + 0.61, 0.47, 14.69);
  }
  // Branches are tapered cylinders supporting irregular clusters of foliage.
  function branch(a, b, r) {
    const delta = b.clone().sub(a),
      center = b.clone().add(a).multiplyScalar(0.5);
    const twig = new T.CylinderGeometry(0.49 * r, r, delta.length(), 7);
    twig.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize()));
    add(0x624834, twig, center.x, center.y, center.z);
  }
  function pine(x, z, h, size) {
    const base = new T.Vector3(x, 0, z),
      fork = new T.Vector3(x + 0.33, h * 0.55, z - 0.21);
    branch(base, fork, 0.065 * size);
    for (let i = 0; i < 10; i++) {
      const a = i * 2.39,
        r = size * Math.sqrt(i / 9);
      const tip = new T.Vector3(x + Math.cos(a) * r, h - r * 0.4 + 0.14 * Math.sin(i), z + Math.sin(a) * r);
      branch(fork, tip, 0.033 * size);
      const crown = new T.DodecahedronGeometry(1, 0).scale(0.76 * size, 0.32 * size, 0.69 * size).rotateY(a);
      add([0x535f3c, 0x69734e, 0x606a44][i % 3], crown, tip.x, tip.y, tip.z);
    }
  }
  pine(-0.5, 16.9, 5.55, 1.52);
  pine(18.64, 14.38, 4.23, 1.43);
  pine(2.84, 6.96, 3.83, 0.69);
  // Merge static geometry by material. Keep separate batches for the lifting roof.
  const lines = new T.LineBasicMaterial({
    color: 0xbad7d9,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  });
  for (const { tone, top, geometry } of batches.values()) {
    const merged = mergeGeometries(geometry);
    const transparent = tone === glass;
    const solid = new T.Mesh(
      merged,
      new T.MeshStandardMaterial({
        color: tone,
        transparent,
        roughness: 0.8,
        opacity: transparent ? 0.32 : 1,
      }),
    );
    solid.receiveShadow = true;
    solid.castShadow = !transparent;
    const outline = new T.LineSegments(new T.EdgesGeometry(merged, 4), top ? lines.clone() : lines);
    outline.visible = false;
    parts.push({ solid, outline, top });
    (top ? roof : structure).add(solid, outline);
    geometry.forEach((g) => g.dispose());
  }
  return { structure, roof, parts };
}

export function mount(viewer) {
  const canvas = viewer.querySelector('canvas'),
    context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) return;
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-16, 16, 12, -12, 0.1, 130);
  const { structure, roof, parts } = study();
  const light = new T.DirectionalLight(0xffedd5, 2.44);
  light.position.set(-5, 25, 15);
  light.target.position.set(9, 0, 8);
  light.castShadow = true;
  Object.assign(light.shadow.camera, { left: -17, right: 17, top: 16, bottom: -16, near: 0.1, far: 65 });
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.bias = -0.00032;
  light.shadow.normalBias = 0.018;
  const floor = new T.Mesh(
    new T.PlaneGeometry(90, 90),
    new T.ShadowMaterial({ opacity: 0.16, color: 0x493828 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(9, -0.69, 8);
  floor.receiveShadow = true;
  scene.add(floor, structure, roof, light, light.target, new T.HemisphereLight(0xfffcf8, 0xdae4ed, 1.67));

  const initial = { angle: 0.54, pitch: 0.54, level: 0 };
  const target = { ...initial },
    view = { ...initial };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let wire = false,
    frame = 0,
    last = 0,
    stopped = false;
  function draw(now) {
    frame = 0;
    if (stopped) return;
    const easing = reduced.matches ? 1 : 1 - Math.exp(-Math.min((now - last) / 1000, 0.12) * 10);
    last = now;
    for (const axis in view) {
      if (Math.abs(target[axis] - view[axis]) < 0.001) view[axis] = target[axis];
      else {
        view[axis] += (target[axis] - view[axis]) * easing;
        invalidate();
      }
    }
    const { angle, pitch, level } = view;
    const y = pitch + level * 0.325;
    const range = 50 * Math.cos(y);
    const w = Math.max(
      33.25,
      (canvas.clientWidth / canvas.clientHeight) * (18 + 15 * Math.max(0, Math.sin(y) - 0.405)),
    );
    const h = (w * canvas.clientHeight) / canvas.clientWidth;
    Object.assign(camera, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 });
    camera.updateProjectionMatrix();
    camera.position.set(9 + Math.sin(angle) * range, 1 + 50 * Math.sin(y), 7.8 + Math.cos(angle) * range);
    camera.lookAt(9, 1, 7.8);
    roof.position.y = level * 3.2;
    roof.visible = level < 0.999;
    for (const { solid, outline, top } of parts) {
      solid.visible = !wire;
      outline.visible = wire;
      if (!top) continue;
      if (solid.material.transparent !== level > 0) {
        solid.material.transparent = level > 0;
        solid.material.needsUpdate = true;
      }
      solid.material.opacity = 1 - level;
      outline.material.opacity = 0.75 * (1 - level);
      solid.castShadow = level < 0.4;
    }
    floor.visible = !wire;
    scene.background = wire ? new T.Color(0x151b1e) : null;
    renderer.render(scene, camera);
  }
  function invalidate() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  const observer = new ResizeObserver(() => {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    invalidate();
  });
  observer.observe(canvas);
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    stopped = true;
    viewer.classList.remove('ready');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    stopped = false;
    viewer.classList.add('ready');
    invalidate();
  });
  const roofButton = viewer.querySelector('#roof'),
    wireButton = viewer.querySelector('#wire');
  function controls() {
    roofButton.setAttribute('aria-pressed', String(!!target.level));
    roofButton.querySelector('span').textContent = target.level ? 'Lower roof' : 'Lift roof';
    wireButton.setAttribute('aria-pressed', String(wire));
    viewer.classList.toggle('wired', wire);
    invalidate();
  }
  roofButton.onclick = () => {
    target.level = 1 - target.level;
    controls();
  };
  wireButton.onclick = () => {
    wire = !wire;
    controls();
  };
  function reset() {
    view.angle =
      initial.angle + Math.atan2(Math.sin(view.angle - initial.angle), Math.cos(view.angle - initial.angle));
    Object.assign(target, initial);
    wire = false;
    controls();
  }
  viewer.querySelector('#reset').onclick = reset;
  function turn(a, b) {
    target.angle += a;
    target.pitch = T.MathUtils.clamp(target.pitch + b, 0.2, 1.14);
    invalidate();
  }
  let drag = null;
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY };
  };
  canvas.onpointermove = (e) => {
    if (!drag || !e.isPrimary) return;
    turn(((drag.x - e.clientX) * 5) / canvas.clientWidth, ((e.clientY - drag.y) * 2) / canvas.clientHeight);
    drag = { x: e.clientX, y: e.clientY };
  };
  canvas.onlostpointercapture = () => {
    drag = null;
  };
  canvas.onkeydown = (e) => {
    const change = { ArrowRight: [-0.21, 0], ArrowLeft: [0.21, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] }[
      e.key
    ];
    if (e.key === 'Home') reset();
    else if (change) turn(...change);
    else return;
    e.preventDefault();
  };
  viewer.classList.add('ready');
}
