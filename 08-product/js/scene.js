import * as T from './vendor/three.module.min.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';

const { sin, cos, abs, min, max, exp, PI } = Math,
  mix = T.MathUtils.lerp,
  gate = T.MathUtils.smoothstep;
let seed = 382;
const random = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const tile = Float32Array.from({ length: 65536 }, random);
function noise(x, z) {
  const a = Math.floor(x),
    b = Math.floor(z),
    u = x - a,
    v = z - b;
  const f = u * u * (3 - 2 * u),
    h = v * v * (3 - 2 * v);
  const read = (i, j) => tile[(i & 255) + 256 * (j & 255)];
  return mix(mix(read(a, b), read(a + 1, b), f), mix(read(a, b + 1), read(a + 1, b + 1), f), h);
}
const gap = (x, z) =>
  0.62 +
  x * 0.43 +
  sin(x * 2.7) * 0.21 +
  sin(z * 3.2) * 0.08 +
  (noise(x * 3, z * 3) - 0.5) * 0.51 +
  (noise(x * 14, z * 14) - 0.5) * 0.2 -
  z;
const land = (x, z, g = gap(x, z)) => {
  const rise =
    0.28 +
    0.38 * noise(x * 0.79 + 4, z * 0.82) +
    noise(3 * x, 3 * z) * 0.11 +
    0.18 * sin(x * 1.6 - z * 0.78) +
    0.18 * noise(x * 1.7, z * 1.2);
  const face = gate(g, -0.05, 0.31);
  return (
    (rise + noise(24 * x, 24 * z) * 0.019) * (face - 0.05) +
    (1 - gate(g, 0.08, 0.51)) * (0.13 * noise(x * 12, z * 11) - 0.04)
  );
};
const w = 5,
  d = 4.2;
function farm(soft) {
  const park = new T.Group();
  const a = soft ? 116 : 200,
    b = soft ? 98 : 168,
    cliff = new T.PlaneGeometry(w, d, a, b);
  cliff.rotateX(-PI / 2);
  const pos = cliff.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const lo = new T.Color('#667a30'),
    hi = new T.Color('#ceeb64'),
    rock = new T.Color('#465448'),
    chalk = new T.Color('#adba9a');
  const grass = new T.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      g = gap(x, z),
      y = land(x, z, g);
    pos.setY(i, y);
    const patch = noise(1.7 * x, z * 1.8) * 0.72 + 0.34 * noise(x * 8, z * 7) + 0.33 * random();
    grass
      .copy(rock)
      .lerp(chalk, 0.46 * random())
      .lerp(lo.clone().lerp(hi, patch * 0.9), gate(g, 0.14, 0.43));
    grass.toArray(col, i * 3);
  }
  cliff.setAttribute('color', new T.BufferAttribute(col, 3));
  cliff.computeVertexNormals();
  const soil = new T.Mesh(cliff, new T.MeshLambertMaterial({ vertexColors: true }));
  soil.receiveShadow = true;
  park.add(soil);
  const ocean = new T.PlaneGeometry(w, d, a, b);
  ocean.rotateX(-PI / 2);
  const p = ocean.attributes.position;
  const aqua = new T.Color('#199988'),
    deep = new T.Color('#075363'),
    foam = new T.Color('#e6fefa');
  const water = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      g = gap(x, z);
    p.setY(i, 0.035 + 0.017 * noise(4 * x - 12 * z, z * 12));
    grass.copy(deep).lerp(aqua, min(1, 0.43 * noise(x * 2, z * 4) + 0.79 * gate(g, -1.69, 0)));
    const bubbles =
      gate(g, -0.4, 0.15) * (0.72 + random() * 0.44) + gate(noise(x * 6 - z * 22, z * 37), 0.72, 1) * 0.52;
    grass.lerp(foam, min(1, bubbles)).toArray(water, i * 3);
  }
  ocean.setAttribute('color', new T.BufferAttribute(water, 3));
  ocean.computeVertexNormals();
  const sea = new T.Mesh(
    ocean,
    soft
      ? new T.MeshLambertMaterial({ vertexColors: true })
      : new T.MeshPhongMaterial({ vertexColors: true, shininess: 22, specular: 0x295a67 }),
  );
  sea.receiveShadow = true;
  park.add(sea);
  // Exposed layers on the four cut walls, sharing the top grid's perimeter.
  const ids = [
    ...Array.from({ length: a }, (_, i) => i),
    ...Array.from({ length: b }, (_, i) => a + i * (a + 1)),
    ...Array.from({ length: a }, (_, i) => pos.count - 1 - i),
    ...Array.from({ length: b }, (_, i) => (a + 1) * (b - i)),
  ];
  const facade = new T.BufferGeometry(),
    verts = [],
    colors = [],
    index = [];
  const levels = soft ? 5 : 11;
  for (const id of ids) {
    const x = pos.getX(id),
      z = pos.getZ(id),
      g = gap(x, z),
      y = Math.max(pos.getY(id), p.getY(id));
    const shore = gate(g, -0.017, 0.03);
    for (let r = 0; r <= levels; r++) {
      const f = r / levels,
        l = 0.32 + 0.9 * noise(r * 0.56 + x * 2, z * 2 + r * 0.42);
      let h = mix(y, -0.34, f);
      h += 0.028 * sin(2 * x + z * 2 + f * 10) * sin(PI * f);
      const edge = new T.Color('#042f3d').lerp(aqua, 0.69 * (1 - f));
      const slice = new T.Color(r === 0 ? '#697938' : r === 1 ? '#524638' : '#453f32').multiplyScalar(
        l * 0.8 + random() * 0.25,
      );
      edge.lerp(slice, shore);
      verts.push(x, h, z);
      colors.push(edge.r, edge.g, edge.b);
    }
  }
  for (let i = 0; i < ids.length; i++)
    for (let r = 0; r < levels; r++) {
      const t = i * (levels + 1) + r,
        n = ((i + 1) % ids.length) * (levels + 1) + r;
      index.push(t, n, n + 1, n + 1, t + 1, t);
    }
  facade.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  facade.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  facade.setIndex(index);
  facade.computeVertexNormals();
  park.add(new T.Mesh(facade, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })));
  const parts = [],
    tone = new T.Color(),
    up = new T.Vector3(0, 1, 0);
  const addGeo = (g, color, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) => {
    g.scale(sx, sy, sz);
    g.rotateY(ry);
    g.translate(x, y, z);
    const arr = new Float32Array(g.attributes.position.count * 3);
    tone.set(color);
    for (let j = 0; j < arr.length; j += 3) tone.toArray(arr, j);
    g.setAttribute('color', new T.BufferAttribute(arr, 3));
    parts.push(g);
  };
  for (let i = 0; i < (soft ? 240 : 530); i++) {
    const x = random() * 4.86 - 2.43,
      z = random() * 4.06 - 2.03,
      g = gap(x, z);
    if (g < -0.3 || g > 0.39) continue;
    const s = 0.032 + random() * 0.094;
    addGeo(
      soft ? new T.IcosahedronGeometry(s, 0) : new T.DodecahedronGeometry(s, 0),
      ['#3f574c', '#69847b', '#8c9383'][i % 3],
      x,
      land(x, z),
      z,
      1,
      1 + random() * 1.28,
      0.82,
      random() * 2,
    );
  }
  const hosts = [
    [0.84, 0.52, 1.04],
    [-1.42, -0.75, 0.85],
    [1.82, -1.13, 0.77],
    [-0.23, -1.62, 0.65],
  ];
  const pad = (x, z) => hosts.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < 0.24);
  // Low clumps of shrub and rock around the wind-blown headland.
  for (let i = 0; i < (soft ? 2000 : 4600); i++) {
    const x = random() * 4.83 - 2.415,
      z = random() * 4.03 - 2.015,
      g = gap(x, z);
    if (g < 0.41 || pad(x, z) || noise(1.42 * x + 11, 1.42 * z) < 0.57 || random() < 0.58) continue;
    const s = (soft ? 0.035 : 0.019) + random() ** 2 * 0.087;
    addGeo(
      new T.IcosahedronGeometry(s),
      ['#487024', '#4a6234', '#314d2c', '#6a8539'][i % 4],
      x,
      land(x, z),
      z,
      1,
      1.2,
      0.78,
      random() * 2,
    );
  }
  const rocks = mergeGeometries(parts);
  const details = new T.Mesh(rocks, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  details.castShadow = details.receiveShadow = true;
  park.add(details);
  // Compound gravel tracks follow the same heightfield as the foundations.
  const route = [
    [-1.42, -0.75],
    [-1.86, -1.22],
    [-1.42, -1.6],
    [-0.23, -1.62],
    [0.55, -1.33],
    [1.82, -1.13],
    [1.02, -0.64],
    [0.58, -0.38],
    [0.84, 0.52],
    [1.46, 0.47],
    [2.5, 1.12],
  ];
  const track = new T.CatmullRomCurve3(route.map(([x, z]) => new T.Vector3(x, 0, z)));
  const pts = track.getPoints(240);
  pts.forEach((s) => (s.y = land(s.x, s.z) + 0.007));
  const path = new T.Mesh(
    new T.TubeGeometry(new T.CatmullRomCurve3(pts), soft ? 115 : 360, 0.026, soft ? 3 : 5, false),
    new T.MeshLambertMaterial({ color: '#ddd19f' }),
  );
  path.receiveShadow = true;
  park.add(path);
  return { park, hosts, soil, sea };
}
function airfoil() {
  const g = new T.BufferGeometry(),
    pos = [],
    idx = [];
  for (let j = 0; j <= 16; j++) {
    const t = j / 16,
      rad = 0.039 * (1 - t * t) + 0.014,
      twist = 0.48 * (1 - t);
    for (let i = 0; i < 12; i++) {
      const th = (i / 12) * PI * 2,
        r = rad * (1 - 0.5 * exp(-t * 16));
      const x = r * cos(th),
        z = 0.28 * r * sin(th);
      pos.push(
        x * cos(twist) - z * sin(twist) - t * t * 0.065,
        t * 0.94 + 0.048,
        z * cos(twist) + x * sin(twist) + 0.067 * t * t,
      );
      if (j) {
        const n = i + 12 * j,
          h = ((i + 1) % 12) + 12 * j;
        idx.push(n, n - 12, h, h, n - 12, h - 12);
      }
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function turbine(x, z, size, blade, soft) {
  const unit = new T.Group(),
    hub = new T.Group(),
    parts = [];
  const metal = new T.MeshPhongMaterial({
    color: '#f5fcf6',
    specular: '#8caaaa',
    shininess: 39,
    side: T.DoubleSide,
  });
  const graphite = new T.MeshPhongMaterial({ color: '#24443c' });
  const part = (parent, geometry, mat, x, y, z, rx = 0, rz = 0) => {
    const m = new T.Mesh(geometry, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, 0, rz);
    parent.add(m);
    m.castShadow = true;
    parts.push(m);
    return m;
  };
  part(
    unit,
    new T.CylinderGeometry(0.148, 0.173, soft ? 0.088 : 0.166, 24),
    new T.MeshLambertMaterial({ color: '#dddcd2' }),
    0,
    soft ? 0.026 : -0.013,
    0,
  );
  part(unit, new T.CylinderGeometry(0.045, 0.083, 1.54, 24), metal, 0, 0.81, 0);
  for (let i = 0; i < 3; i++)
    part(
      unit,
      new T.CylinderGeometry(0.08 - i * 0.001, 0.08 - i * 0.001, 0.018, 24),
      graphite,
      0,
      0.186 + i * 0.03,
      0,
    );
  part(unit, new T.CylinderGeometry(0.095, 0.076, 0.278, 16), metal, 0, 1.58, -0.047, PI / 2);
  part(unit, new T.CylinderGeometry(0.074, 0.073, 0.028, 16), graphite, 0, 1.58, 0.099, PI / 2);
  part(hub, new T.SphereGeometry(0.094, 16, 12), metal, 0, 0, 0.02).scale.z = 1.36;
  part(hub, new T.SphereGeometry(0.021, 10, 6), graphite, 0, 0, 0.139);
  for (let i = 0; i < 3; i++) part(hub, blade, metal, 0, 0, 0, 0, (i * PI * 2) / 3);
  unit.add(hub);
  hub.position.set(0, 1.58, 0.165);
  unit.position.set(x, land(x, z), z);
  unit.scale.setScalar(size);
  unit.rotation.y = 0.23;
  hub.rotation.z = random() * PI;
  return { unit, hub };
}
function shadow(soft) {
  const shade = document.createElement('canvas');
  shade.width = shade.height = 256;
  const c = shade.getContext('2d');
  const grad = c.createRadialGradient(128, 128, 34, 128, 128, 127);
  grad.addColorStop(0, soft ? '#00000056' : '#1b281d72');
  grad.addColorStop(0.53, soft ? '#00000029' : '#34412e44');
  grad.addColorStop(1, soft ? '#00000000' : '#19241600');
  c.fillStyle = grad;
  c.fillRect(0, 0, 256, 256);
  const floor = new T.Mesh(
    new T.PlaneGeometry(8, 7.2),
    new T.MeshBasicMaterial({ transparent: true, map: new T.CanvasTexture(shade), depthWrite: false }),
  );
  floor.position.set(0.13, -0.45, 0.14);
  floor.rotation.x = -PI / 2;
  return floor;
}
function currents() {
  const geom = new T.BufferGeometry(),
    arr = [];
  for (let i = 0; i < 34; i++) {
    const z = random() * 4 - 2,
      y = 1.2 + random() * 1.01,
      offset = random();
    for (let j = 0; j < 20; j++) {
      const x = offset + (0.12 * j) / 20;
      arr.push(x, y, z, x + 0.006, y, z);
    }
  }
  geom.setAttribute('position', new T.Float32BufferAttribute(arr, 3));
  const mat = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, ink: { value: new T.Color('#357460') } },
    vertexShader: `
  uniform float time;
  varying float falloff;
  void main(){
   vec3 p=position;
   float t=fract(p.x-time);
   falloff=sin(t*3.14159);
   p.x=(t-.5)*8.;
   p.y+=.14*sin(p.x*1.7+p.z);
   p.z+=.29*sin(p.x*.9+p.y);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`,
    fragmentShader: `
  uniform vec3 ink;
  varying float falloff;
  void main(){gl_FragColor=vec4(ink,falloff*.29);}
  `,
    transparent: true,
    depthWrite: false,
  });
  const streaks = new T.LineSegments(geom, mat);
  streaks.frustumCulled = false;
  return streaks;
}
export function createFarm(el, reduced) {
  const canvas = el.querySelector('canvas'),
    pin = el.querySelector('#pin');
  const lite =
    navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4 || navigator.connection?.saveData;
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, preserveDrawingBuffer: false });
  if (!gl) return;
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const soft = info && /swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = soft ? T.BasicShadowMap : T.PCFShadowMap;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-4, 4, 3, -3, 0.01, 100);
  const { park, hosts, soil, sea } = farm(soft),
    blade = airfoil();
  seed = 609654190; // Independent rotor orientations for both terrain resolutions.
  const turbines = hosts.map(([x, z, s]) => turbine(x, z, s, blade, soft));
  turbines.forEach(({ unit }) => park.add(unit));
  const streaks = currents(),
    cast = shadow(soft);
  park.add(streaks, cast);
  scene.add(park);
  // A depth prepass keeps hidden surfaces from obscuring the triangulation.
  const mask = new T.MeshBasicMaterial({
    colorWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: 2,
    polygonOffsetUnits: 1,
    side: T.DoubleSide,
  });
  const shells = [];
  for (const mesh of [...park.children]) {
    if (!mesh.isMesh || mesh.material.map) continue;
    const shell = new T.Mesh(mesh.geometry, mask);
    shell.visible = false;
    shells.push(shell);
    park.add(shell);
  }
  // Software GL keeps the static terrain layer in a render target. Rotor
  // geometry and streamlines still update live. Orbit, viewport and material
  // changes re-rasterize the 3D terrain using the same camera as the rotors.
  const ground = park.children.filter((obj) => obj !== streaks && !obj.isGroup && !shells.includes(obj));
  const terrain = soft ? new T.WebGLRenderTarget(1, 1, { samples: 4, colorSpace: T.SRGBColorSpace }) : null;
  let pose = '';
  function draw() {
    if (!soft) {
      renderer.render(scene, camera);
      return;
    }
    const key = [yaw, pitch, wire].join(':');
    if (key !== pose) {
      terrain.setSize(canvas.width, canvas.height);
      turbines.forEach((t) => (t.unit.visible = false));
      streaks.visible = false;
      scene.background = null;
      renderer.shadowMap.enabled = !wire;
      renderer.setRenderTarget(terrain);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.shadowMap.enabled = false;
      turbines.forEach((t) => (t.unit.visible = true));
      streaks.visible = !wire;
      scene.background = terrain.texture;
      pose = key;
    }
    ground.forEach((obj) => (obj.visible = false));
    shells.forEach((obj) => (obj.visible = false));
    renderer.render(scene, camera);
    ground.forEach((obj) => (obj.visible = obj !== cast || !wire));
    shells.forEach((obj) => (obj.visible = wire));
  }
  const skylight = new T.HemisphereLight('#f0ffff', '#ffe8cb', 1.64);
  const sun = new T.DirectionalLight('#fffadd', 2.52);
  sun.position.set(-5.4, 6.8, 2.4);
  sun.castShadow = true;
  const mapSize = soft ? 384 : lite ? 768 : 1536;
  sun.shadow.mapSize.set(mapSize, mapSize);
  Object.assign(sun.shadow.camera, { left: -4.7, right: 4.7, top: 4.7, bottom: -4.7, near: 0.1, far: 16 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.007;
  sun.shadow.bias = -0.00015;
  const rim = new T.DirectionalLight('#8fbec9', 1.14);
  rim.position.set(4, 4, -3);
  scene.add(sun, skylight, rim);
  let hot = false,
    go = !reduced.matches,
    frame = 0,
    last = 0,
    visible = true,
    dirty = true,
    lost = false,
    wire = false;
  let target = 0,
    yaw = 0,
    cursor = 0,
    pitch = 0,
    drag = null,
    speed = 0.95,
    desiredSpeed = 0.95;
  const src = new Map(),
    wireInk = new T.MeshBasicMaterial({ color: '#16684c', wireframe: true, transparent: true, opacity: 0.76 }),
    edgeInk = new T.MeshBasicMaterial({ color: '#315845', wireframe: true, transparent: true, opacity: 0.38 });
  const point = new T.Vector3();
  let viewportHeight = 0;
  function layout() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        soft ? 1 : lite ? 1 : 1.75,
        Math.sqrt((soft ? 385000 : lite ? 820000 : 1800000) / (w * h)),
      ),
    );
    renderer.setSize(w, h, false);
    viewportHeight = h;
    pose = '';
    const width = max(7.36, ((w / h > 1.5 ? 6.55 : 5.94) * w) / h),
      height = (width * h) / w;
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.updateProjectionMatrix();
    invalidate();
  }
  function tick(t) {
    frame = 0;
    if (!visible || lost || document.hidden) return;
    const dt = min(soft ? 0.27 : 0.12, (t - last) / 1000);
    if (!dirty && go && dt < (soft ? 0.099 : lite ? 0.031 : 0.016)) {
      frame = requestAnimationFrame(tick);
      return;
    }
    last = t;
    dirty = false;
    const ease = reduced.matches || soft ? 1 : 1 - exp(-dt * (drag ? 31 : 11));
    yaw += (target + cursor - yaw) * ease;
    speed += (desiredSpeed - speed) * ease;
    park.rotation.y = yaw;
    if (go) {
      turbines.forEach(({ hub }, i) => (hub.rotation.z += dt * speed * (1 + 0.043 * i)));
      streaks.material.uniforms.time.value += dt * speed * 0.19;
    }
    camera.position.set(5.85, 7.65 + pitch, 10.8);
    camera.lookAt(0, 1.11, 0);
    camera.updateMatrixWorld();
    draw();
    turbines[0].hub.getWorldPosition(point);
    point.project(camera);
    pin.style.left = (0.5 + point.x * 0.5) * 100 + '%';
    pin.style.top = (0.5 - point.y * 0.5) * viewportHeight + 'px';
    pin.classList.toggle('flip', point.x > 0.28);
    if (!hot) {
      canvas.tabIndex = 0;
      el.classList.add('rendered');
      hot = true;
    }
    if (go || Math.abs(yaw - target - cursor) > 0.001) frame = requestAnimationFrame(tick);
  }
  function invalidate() {
    dirty = true;
    if (!frame) frame = requestAnimationFrame(tick);
  }
  function reset() {
    cursor = target = pitch = 0;
    invalidate();
  }
  function toggleMesh(value) {
    wire = value;
    pose = '';
    const dark = document.documentElement.dataset.theme === 'dark';
    wireInk.color.set(dark ? '#cdff63' : '#063728');
    edgeInk.color.set(dark ? '#82d4ce' : '#2e6652');
    park.traverse((obj) => {
      if (!obj.isMesh || obj.material.map || obj.material === mask) return;
      if (!src.has(obj)) src.set(obj, obj.material);
      obj.material = wire ? (obj === soil || obj === sea ? edgeInk : wireInk) : src.get(obj);
    });
    shells.forEach((shell) => (shell.visible = wire));
    streaks.visible = cast.visible = !wire;
    renderer.shadowMap.enabled = !wire;
    invalidate();
  }
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'Home') reset();
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      target += e.key === 'ArrowLeft' ? -0.32 : 0.32;
      invalidate();
    } else return;
    e.preventDefault();
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: target + cursor };
    cursor = 0;
  });
  // Keep the model controls responsive immediately after a horizontal drag.
  canvas.addEventListener('touchmove', (e) => {
    if (!drag || !e.cancelable || e.touches.length !== 1) return;
    const finger = e.touches[0];
    if (Math.abs(finger.clientX - drag.x) > Math.abs(finger.clientY - drag.y) * 1.5)
      e.preventDefault();
  }, { passive: false });
  canvas.addEventListener('pointermove', (e) => {
    if (drag && drag.id === e.pointerId) target = drag.from + ((e.clientX - drag.x) * 5) / canvas.clientWidth;
    else if (e.pointerType === 'mouse' && !soft && !reduced.matches) {
      cursor = (e.offsetX / canvas.clientWidth - 0.5) * 0.38;
      pitch = (e.offsetY / canvas.clientHeight - 0.5) * 2.1;
    } else return;
    invalidate();
  });
  canvas.addEventListener('pointerleave', () => {
    if (!drag) {
      cursor = pitch = 0;
      invalidate();
    }
  });
  canvas.addEventListener('lostpointercapture', () => {
    drag = null;
  });
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost = true;
    canvas.tabIndex = -1;
    el.classList.remove('rendered');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    hot = false;
    pose = '';
    invalidate();
  });
  document.addEventListener('visibilitychange', invalidate);
  new ResizeObserver(layout).observe(canvas);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) invalidate();
  }).observe(el);
  layout();
  return {
    reset,
    mesh: toggleMesh,
    play(v) {
      go = v;
      invalidate();
    },
    wind(i) {
      desiredSpeed = [0.42, 0.97, 1.94][i];
      invalidate();
    },
    theme() {
      toggleMesh(wire);
    },
  };
}
