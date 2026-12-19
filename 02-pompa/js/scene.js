import * as T from './vendor/three.module.min.js';

const PI = Math.PI,
  turn = PI * 2,
  V = T.Vector3;
let seed = 97;
function random() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function surface(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c.getContext('2d');
}
function texture(ctx) {
  const t = new T.CanvasTexture(ctx.canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function circle(c, x, y, r, color) {
  c.beginPath();
  c.arc(x, y, r, 0, turn);
  c.fillStyle = color;
  c.fill();
}
function rays(c, n, r, h) {
  c.beginPath();
  for (let i = 0; i < 2 * n; i++) {
    const a = (PI * i) / n,
      d = i % 2 ? r : h;
    c.lineTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  c.closePath();
  c.fill();
}
function printCan(f, logo) {
  const c = surface(1800, 1200),
    cream = '#fff7d8',
    ink = '#54132c';
  c.fillStyle = f.pack;
  c.fillRect(0, 0, 1800, 1200);
  c.fillStyle = f.base;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(1800, 0);
  c.lineTo(1800, 550);
  for (let i = 0; i <= 1800; i++) c.lineTo(1800 - i, 560 + 60 * Math.sin(i / 120));
  c.fill();
  c.save();
  c.translate(900, 780);
  c.fillStyle = f.base;
  rays(c, 32, 175, 350);
  c.restore();
  for (let i = 0; i < 150; i++) {
    const x = random() * 1800,
      y = random() * 1200;
    if (Math.abs(x - 900) < 220) continue;
    c.save();
    c.translate(x, y);
    c.fillStyle = cream;
    c.globalAlpha = 0.72;
    if (random() > 0.65) rays(c, 4, 5, 21);
    else circle(c, 0, 0, random() * 7 + 1, cream);
    c.restore();
  }
  c.textAlign = 'center';
  c.fillStyle = ink;
  c.font = '800 24px Outfit';
  for (let i = 0; i < 7; i++) c.fillText('✳   REAL FRUIT   ✳', i * 258 + 129, 88);
  c.save();
  c.translate(900, 369);
  c.rotate(-0.16);
  c.fillStyle = ink;
  c.font = '950 29px Outfit';
  c.fillText('SPARKLING FRUIT SODA', 0, -135);
  c.drawImage(logo, -365, -125, 730, 270);
  c.font = '34px Bowlby';
  c.fillText(f.fruit.toUpperCase(), 0, 209);
  c.restore();
  c.save();
  c.translate(900, 790);
  c.rotate(-0.18);
  c.strokeStyle = ink;
  c.lineWidth = 8;
  circle(c, 0, 0, 137, f.skin);
  c.stroke();
  circle(c, 0, 0, 122, cream);
  circle(c, 0, 0, 112, f.flesh);
  for (let i = 0; i < 10; i++) {
    c.rotate(turn / 10);
    c.fillStyle = cream;
    c.beginPath();
    c.moveTo(-2, 109);
    c.lineTo(2, 109);
    c.lineTo(8, 0);
    c.lineTo(-8, 0);
    c.fill();
  }
  circle(c, 0, 0, 71, f.flesh);
  c.fillStyle = ink;
  c.lineCap = 'round';
  for (const x of [-30, 30]) {
    c.beginPath();
    c.ellipse(x, -23, 10, 26, 0, 0, turn);
    c.fill();
    circle(c, x + 3, -34, 3, 'white');
  }
  c.beginPath();
  c.arc(0, 1, 55, 0.1, PI - 0.1);
  c.quadraticCurveTo(0, 36, -55, 6);
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(0, -136);
  c.bezierCurveTo(0, -185, 88, -197, 134, -162);
  c.quadraticCurveTo(84, -98, 0, -136);
  c.fillStyle = '#82c43a';
  c.fill();
  c.stroke();
  c.restore();
  c.font = '800 26px Outfit';
  c.fillStyle = cream;
  c.fillText('330 ML   •   11.2 FL OZ', 900, 1016);
  c.font = '900 16px Outfit';
  c.fillText('PRESSED IN VALENCIA', 900, 1046);
  for (const x of [180, 1620]) {
    if (x === 1620) {
      c.fillStyle = ink;
      c.font = '32px Bowlby';
      c.fillText('EL SALER', x, 342);
      c.font = '850 22px Outfit';
      c.fillText('SUMMER OF 2019', x, 388);
      c.font = '700 21px Outfit';
      [
        'One borrowed juicer.',
        'Two sisters behind',
        'a beach bar in Spain.',
        'That’s where our',
        'first sodas started.',
      ].forEach((line, i) => c.fillText(line, x, 480 + i * 36));
      c.fillStyle = cream;
      c.font = '20px Bowlby';
      c.fillText('PLEASE RECYCLE', x, 903);
      c.font = '800 18px Outfit';
      c.fillText('ALUMINIUM  /  41 ALU', x, 940);
      continue;
    }
    c.fillStyle = cream;
    c.fillRect(x - 143, 260, 286, 483);
    c.fillStyle = ink;
    c.font = '20px Bowlby';
    c.fillText('POMPA  /  ' + f.title + ' POP', x, 320);
    c.font = '800 19px Outfit';
    [
      'Sparkling fruit soda',
      'Made with 18% fruit juice',
      'NUTRITION PER 100 ML',
      f.nutr.split('·')[0],
      f.nutr.split('·')[1],
      'Vegan  /  Caffeine free',
      'Serve ice cold',
      'Valencia, Spain',
    ].forEach((line, i) => c.fillText(line, x, 365 + 43 * i));
    c.fillStyle = cream;
    c.fillRect(x - 130, 830, 260, 125);
    c.fillStyle = ink;
    for (let i = 0; i < 235; i += random() * 7 + 2) c.fillRect(x - 117 + i, 845, 1 + random() * 4, 95);
  }
  return texture(c);
}
function studio() {
  const c = surface(1024, 512);
  const grad = c.createLinearGradient(0, 0, 0, 512);
  ['#fff', '#41414a', '#13131d', '#999', '#351725', '#ffd6b9'].forEach((color, i) =>
    grad.addColorStop(i * 0.2, color),
  );
  c.fillStyle = grad;
  c.fillRect(0, 0, 1024, 512);
  for (const [x, w, h] of [
    [65, 95, 250],
    [340, 150, 260],
    [495, 12, 270],
    [820, 42, 255],
    [895, 90, 195],
  ]) {
    c.fillStyle = 'white';
    c.fillRect(x, 130, w, h);
  }
  const env = texture(c);
  env.mapping = T.EquirectangularReflectionMapping;
  return env;
}
function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat);
  parent.add(m);
  m.position.set(x, y, z);
  return m;
}
function metal(color, roughness = 0.21, metalness = 0.88) {
  return new T.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 1.55 });
}
function lathe(points) {
  const geo = new T.LatheGeometry(
    points.map(([r, y]) => new T.Vector2(r, y)),
    96,
    -PI,
  );
  const { uv, position } = geo.attributes;
  for (let i = 0; i < uv.count; i++) uv.setY(i, (position.getY(i) + 1.62) / 3.24);
  return geo;
}
function aluminium(group, low) {
  const silver = metal(0xe4e1d9),
    bevel = metal(0x5c5451),
    bright = metal(0xffffff, 0.16);
  const print = metal(0xffffff, 0.245, 0.12);
  print.envMapIntensity = 0.74;
  mesh(
    group,
    lathe([
      [0.64, -1.62],
      [0.657, -1.59],
      [0.732, -1.52],
      [0.753, -1.48],
      [0.76, -1.42],
      [0.76, 1.3],
      [0.754, 1.36],
      [0.74, 1.39],
      [0.675, 1.5],
      [0.635, 1.58],
      [0.635, 1.62],
    ]),
    print,
  );
  function hoop(r, t, y, mat = silver) {
    const m = mesh(group, new T.TorusGeometry(r, t, 10, 96), mat, 0, y);
    m.rotation.x = PI / 2;
    return m;
  }
  hoop(0.632, 0.042, 1.62);
  hoop(0.627, 0.018, 1.66, bright);
  hoop(0.622, 0.037, -1.622);
  hoop(0.595, 0.015, 1.595, bevel);
  hoop(0.542, 0.013, 1.585, bright);
  hoop(0.518, 0.009, 1.586, bevel);
  mesh(group, new T.CylinderGeometry(0.63, 0.63, 0.03, 96), silver, 0, 1.57);
  mesh(group, new T.CylinderGeometry(0.626, 0.63, 0.02, 96), bevel, 0, -1.625);
  const seal = hoop(0.178, 0.012, 1.59, bevel);
  seal.position.z = 0.29;
  seal.scale.y = 1.1;
  const tab = hoop(0.136, 0.04, 1.625, bright);
  tab.position.z = -0.106;
  tab.scale.y = 1.51;
  mesh(group, new T.CylinderGeometry(0.1, 0.1, 0.047, 28), bright, 0, 1.624, 0.074);
  mesh(group, new T.CylinderGeometry(0.043, 0.043, 0.05, 28), silver, 0, 1.641, 0.074);
  const drops = new T.InstancedMesh(
    new T.SphereGeometry(1, low ? 6 : 9, low ? 4 : 6),
    water(true),
    low ? 325 : 760,
  );
  const obj = new T.Object3D();
  for (let i = 0; i < drops.count; i++) {
    const a = random() * turn,
      y = random() * 2.68 - 1.38;
    const r = (0.006 + 0.032 * Math.pow(random(), 3)) * (Math.cos(a) > 0.84 ? 0.72 : 1);
    obj.position.set(0.759 * Math.sin(a), y, 0.759 * Math.cos(a));
    obj.rotation.y = a;
    obj.scale.set(r, r * (1 + random() * 0.48), r * 0.63);
    obj.updateMatrix();
    drops.setMatrixAt(i, obj.matrix);
  }
  group.add(drops);
  return print;
}
export { studio, printCan, texture, lathe, mesh, metal, surface };
function water(drop = false) {
  return new T.ShaderMaterial({
    uniforms: { tint: { value: new T.Color('#ff9baa') }, drop: { value: drop ? 1 : 0 } },
    side: drop ? T.FrontSide : T.DoubleSide,
    transparent: true,
    depthWrite: false,
    forceSinglePass: true,
    vertexShader: `
    varying vec3 n;
    varying vec3 pos;
    varying vec2 coord;
    void main(){
      vec4 p=vec4(position,1.);
      vec3 N=normal;
      #ifdef USE_INSTANCING
        p=instanceMatrix*p;
        N=mat3(instanceMatrix)*normal;
      #endif
      vec4 eye=modelViewMatrix*p;
      n=normalMatrix*N;
      coord=uv;
      pos=eye.xyz;
      gl_Position=projectionMatrix*eye;
    }`,
    fragmentShader: `
    varying vec3 n;
    varying vec3 pos;
    varying vec2 coord;
    uniform vec3 tint;
    uniform float drop;
    void main(){
      vec3 normalView=normalize(n);
      vec3 eye=normalize(-pos);
      float edge=pow(1.-abs(dot(normalView,eye)),1.6);
      float light=pow(max(0.,dot(normalView,normalize(vec3(-.44,.55,.72)))),22.);
      float spark=pow(max(0.,dot(normalView,normalize(vec3(.48,-.58,.65)))),9.);
      float line=smoothstep(.70,1.,abs(coord.y*2.-1.))*(1.-drop);
      float stripe=pow(abs(dot(normalView,normalize(vec3(.02,.71,.64)))),6.)*(1.-drop);
      float highlight=light+spark*.8+line*.62+stripe*.37;
      vec3 shade=mix(tint,vec3(.11,.026,.004),drop);
      shade=mix(shade,vec3(1.,.992,.89),clamp(highlight+edge*.54,0.,1.));
      float a=mix(.18,.12,drop)+edge*.31+highlight*.77;
      gl_FragColor=vec4(shade,min(1.,a));
      #include <colorspace_fragment>
    }`,
  });
}
async function loadCut(name) {
  const img = new Image();
  img.src = 'assets/textures/cut-' + name + '.webp';
  await img.decode();
  const c = surface(img.width, img.height);
  c.drawImage(img, 0, 0);
  if (name === 'leaf') {
    const pixels = c.getImageData(0, 0, img.width, img.height);
    for (let i = 0; i < pixels.data.length; i += 4)
      pixels.data[i + 3] = Math.min(255, Math.max(0, (226 - pixels.data[i + 2]) * 6));
    c.putImageData(pixels, 0, 0);
  }
  return texture(c);
}
function citrus(leafTexture, thin) {
  const g = new T.Group();
  const skin = metal(0xff9911, 0.63, 0),
    cut = metal(0xffffff, 0.48, 0);
  skin.envMapIntensity = 0.49;
  cut.envMapIntensity = 0.3;
  const noise = surface(256);
  for (let i = 0; i < 18000; i++)
    circle(noise, random() * 256, random() * 256, random() * 1.75, 'rgb(' + random() * 100 + '% 70% 70%)');
  skin.bumpMap = texture(noise);
  skin.bumpScale = 0.16;
  const side = mesh(g, new T.SphereGeometry(0.68, 64, 28, 0, turn, PI / 2, PI / 2), skin);
  side.rotation.x = PI / 2;
  if (thin) side.scale.y = 0.35;
  const face = mesh(g, new T.CircleGeometry(0.681, 80), cut);
  cut.bumpScale = 0.041;
  face.position.z = 0.002;
  const leaf = metal(0xf5ffce, 0.62, 0);
  Object.assign(leaf, {
    side: T.DoubleSide,
    map: leafTexture,
    alphaTest: 0.47,
    bumpMap: leafTexture,
    bumpScale: 0.044,
    envMapIntensity: 0.35,
  });
  const geo = new T.PlaneGeometry(1, 1, 16, 10),
    p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getY(i) + 0.5,
      y = -p.getX(i);
    p.setXYZ(i, x * 0.95, y * 0.54, 0.2 * Math.sin(PI * x) + Math.abs(y) * 0.28);
  }
  geo.computeVertexNormals();
  mesh(g, geo, leaf, 0.08, 0.51, -0.22).rotation.z = 1.03;
  const other = mesh(g, geo, leaf, 0.09, 0.55, -0.25);
  other.rotation.z = 0.24;
  other.scale.setScalar(0.85);
  return { g, skin, cut };
}
function splash(scene, low) {
  const liquid = water(),
    root = new T.Group(),
    sheets = [];
  scene.add(root);
  for (let i = 0; i < 3; i++) {
    const sheet = new T.PlaneGeometry(1, 1, low ? 132 : 224, 9);
    const p = sheet.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const u = p.getX(j) + 0.5,
        v = p.getY(j);
      const arc = (0.52 + i * 0.115) * turn * (u - 0.5) + i * PI * 0.72;
      const crest = Math.pow(Math.max(Math.sin(arc * 11.3), 0), 6);
      const radius =
        1.35 + i * 0.21 + 0.21 * Math.cos(arc * 3.4) + v * (0.15 + 0.31 * Math.sin(u * PI) + 0.31 * crest);
      const ripple = 0.027 * Math.sin(arc * 28 + v * 4) + 0.022 * Math.sin(arc * 42 - v * 7);
      p.setXYZ(
        j,
        Math.cos(arc) * radius,
        0.14 * Math.cos(arc * 3) + 0.12 * Math.sin(arc * 6) + v * v * 0.48 + v * crest * 0.36 + ripple,
        Math.sin(arc) * radius,
      );
    }
    sheet.computeVertexNormals();
    const m = mesh(root, sheet, liquid);
    m.rotation.set(i === 1 ? 0.52 : -0.12, 0.66 * i, i === 1 ? 0.23 : -0.41);
    sheets.push(m);
  }
  const beads = new T.InstancedMesh(
    new T.SphereGeometry(1, low ? 6 : 9, low ? 4 : 7),
    liquid,
    low ? 85 : 148,
  );
  const o = new T.Object3D();
  for (let i = 0; i < beads.count; i++) {
    const a = turn * random(),
      r = 1.25 + random() * 1.42,
      size = 0.012 + random() ** 3 * 0.049;
    o.position.set(
      Math.sin(a) * r,
      -0.44 * Math.sin(a) * r + 0.54 * (random() - 0.5) + Math.cos(a) * 0.5,
      Math.cos(a) * r,
    );
    o.scale.set(size * (0.88 + random() * 1.6), size, size);
    o.rotation.z = -0.42 + random() * 0.42;
    o.updateMatrix();
    beads.setMatrixAt(i, o.matrix);
  }
  root.add(beads);
  return { root, liquid, sheets };
}
export async function makeScene(canvas, flavours, reduced) {
  const light =
    matchMedia('(prefers-reduced-data: reduce)').matches ||
    navigator.hardwareConcurrency <= 4 ||
    navigator.deviceMemory <= 4 ||
    navigator.connection?.saveData;
  const requestedLow = light || new URLSearchParams(location.search).get('quality') === 'lite';
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: !requestedLow });
  if (!gl) throw Error('WebGL unavailable');
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  const software =
    !!debug &&
    /swiftshader|llvmpipe|softpipe|software rasterizer/i.test(
      gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),
    );
  const low = requestedLow || software;
  const render = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: !requestedLow });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.1, 80);
  scene.environment = studio();
  const sun = new T.DirectionalLight('#fff8eb', 2.45);
  sun.position.set(-5, 7, 5);
  scene.add(sun);
  const rim = new T.DirectionalLight('#ffe3bb', 1.45);
  rim.position.set(6, 3, -2);
  scene.add(rim);
  scene.add(new T.HemisphereLight('#fff7e2', '#ffc8ae', 1.13));
  const tilt = new T.Group(),
    can = new T.Group();
  tilt.add(can);
  scene.add(tilt);
  const print = aluminium(can, low);
  const logo = document.querySelector('.brand img');
  const [leaf, ...cuts] = await Promise.all(['leaf', 'pink', 'lime', 'sun'].map(loadCut));
  const fruit = [citrus(leaf, false), citrus(leaf, true)];
  fruit.forEach((o) => scene.add(o.g));
  const splashFx = splash(scene, low);
  await Promise.all([
    logo.decode(),
    document.fonts.load('40px Bowlby'),
    document.fonts.load('800 24px Outfit'),
  ]);
  const labels = [];
  function apply(i) {
    const f = flavours[i];
    print.map = labels[i] ??= printCan(f, logo);
    splashFx.liquid.uniforms.tint.value.set(f.base);
    for (const o of fruit) {
      o.skin.color.set(f.skin);
      o.cut.map = cuts[i];
      o.cut.bumpMap = cuts[i];
    }
  }
  apply(0);
  const sparkle = water();
  sparkle.uniforms.tint.value.set('#ffffff');
  const count = low ? 44 : 82,
    orb = new T.InstancedMesh(new T.SphereGeometry(1, low ? 6 : 10, low ? 4 : 7), sparkle, count);
  scene.add(orb);
  const obj = new T.Object3D();
  const bubbles = Array.from({ length: count }, () => ({
    x: random() - 0.5,
    y: random(),
    z: random() * 2 - 0.8,
    r: 0.012 + random() ** 4 * 0.067,
  }));
  const shop = canvas.closest('.shop'),
    hero = shop.querySelector('.hero'),
    rack = shop.querySelector('.rack');
  const atomCount = low ? 86 : 220;
  const atomGeo = new T.BufferGeometry();
  const atomData = new Float32Array(atomCount * 3);
  for (let i = 0; i < atomCount; i++) {
    const a = turn * random(),
      r = 1.5 + random() * 2.2;
    atomData[i * 3] = r * Math.sin(a);
    atomData[i * 3 + 1] = Math.cos(a) * 0.95 - 0.31 * r * Math.sin(a) + random() - 0.5;
    atomData[i * 3 + 2] = random() * 1.7 - 1;
  }
  atomGeo.setAttribute('position', new T.BufferAttribute(atomData, 3));
  const mist = new T.Points(
    atomGeo,
    new T.PointsMaterial({
      color: '#fffdf2',
      size: 0.0135,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
  );
  scene.add(mist);
  let w,
    h,
    portrait,
    active = true,
    raf,
    t = 0,
    last = 0,
    baseDpr = 1,
    budget = 1,
    sustained = 0;
  let spin = 0,
    aim = 0,
    pitch = 0,
    yaw = 0,
    drag = null,
    swap = 0,
    switchTween;
  let targetYaw = 0,
    targetPitch = 0,
    velocity = 0,
    flip = 0;
  const clamp = (x) => Math.max(0, Math.min(x, 1));
  const smooth = (x) => x * x * (3 - 2 * x);
  function size() {
    if (shop.classList.contains('flat')) return;
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (!w || !h) return;
    portrait = w <= h;
    baseDpr = Math.min(devicePixelRatio, low ? 1.2 : 1.75, Math.sqrt((low ? 1450000 : 2500000) / (w * h)));
    render.setPixelRatio(baseDpr * budget);
    render.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = portrait ? Math.max(12.85, (6.32 * h) / w) : 9.88;
    camera.updateProjectionMatrix();
    wake();
  }
  function frame(now) {
    raf = 0;
    // A queued animation frame must not hide the posters after context loss.
    if (!active || document.hidden || !w || !h || shop.classList.contains('flat')) return;
    // Only downshift after consecutive slow frames. Ignore long sleeps
    // and isolated first-use shader compilation stalls.
    if (last && now - last < 500 && now - last > 45) sustained++;
    else sustained = 0;
    if (!reduced && sustained >= 20 && budget > 0.76) {
      budget *= 0.86;
      sustained = 0;
      render.setPixelRatio(baseDpr * budget);
    }
    const dt = Math.min(0.09, (now - last) / 1000);
    last = now;
    t += reduced ? 0 : dt;
    const blend = reduced ? 1 : 1 - Math.exp(-dt * 12);
    if (!drag) {
      aim += velocity * dt;
      velocity *= Math.exp(-dt * 5);
    }
    spin += (aim - spin) * blend;
    yaw += (targetYaw - yaw) * blend;
    pitch += (targetPitch - pitch) * blend;
    const H = camera.position.z * 0.57349,
      W = (H * w) / h;
    const rect = canvas.getBoundingClientRect(),
      dock = rack.querySelector('[aria-pressed=true] img').getBoundingClientRect();
    const u = smooth(clamp((window.scrollY / h - 0.08) / 0.96));
    const travelling = Math.sin(u * PI);
    const heroY = portrait ? -0.067 : 0;
    const xLanding = (dock.x + dock.width / 2) / w - 0.5,
      yLanding = 0.5 - (dock.y + dock.height / 2 - rect.y) / h;
    const landingScale = ((dock.height / h) * H) / 3.5;
    const zoom = (1 - u) * (1 + swap * 0.135) + landingScale * u + travelling * (reduced ? 0 : 0.1);
    tilt.scale.setScalar(zoom);
    tilt.position.set(
      W * (xLanding * u - 0.03 * travelling),
      H * (heroY * (1 - u) + yLanding * u + 0.135 * travelling) + Math.sin(t * 1.65) * 0.04 * (1 - u),
      0,
    );
    tilt.rotation.set(
      0.195 + pitch * 0.13 - 0.09 * u,
      0,
      (-0.34 + 0.048 * Math.cos(t * 1.4) + swap * 0.47) * (1 - u) + travelling * 0.61,
    );
    can.rotation.y =
      (spin + yaw * 0.29 + Math.sin(t * 0.92) * 0.07) * (1 - u) +
      flip +
      u * (reduced ? 0 : turn) -
      xLanding * 0.57 * u;
    const back = 1 - smooth(clamp(u * 1.93));
    fruit.forEach(({ g }, i) => {
      const sign = i === 0 ? -1 : 1;
      const x = (portrait ? (i ? 0.34 : 0.32) : i ? 0.256 : 0.24) * W,
        y = (portrait ? (i ? -0.159 : 0.058) : i ? 0.239 : 0.229) * H;
      g.position.set(sign * (x + swap * W * 0.36 + u * W * 0.55), portrait ? y : -sign * y, 0);
      g.position.y += Math.sin(t * 1.45 + i) * 0.078 + pitch * 0.23 + sign * 0.25 * (1 - back);
      g.position.x -= yaw * 0.31;
      g.scale.setScalar((portrait ? 0.73 : 0.96) * (i ? 0.92 : 0.97));
      g.rotation.set(
        0.13 * Math.cos(t + i) + 0.34 + pitch * 0.55,
        sign * -0.8 + yaw * 0.72,
        (i ? -0.59 : -0.32) + 0.16 * Math.sin(t + i) + i * PI + swap * PI + u * sign,
      );
      g.scale.multiplyScalar(Math.sqrt(back));
      g.visible = back > 0;
    });
    const fx = splashFx.root;
    fx.position.set(0, H * heroY, -2.14 + swap * 1.17);
    fx.rotation.set(
      0.08 + Math.sin(t) * 0.036 + pitch * 0.08,
      0.32 * Math.cos(t * 0.52) + yaw * 0.17 + swap * 0.93,
      -0.023 + 0.042 * Math.sin(t * 1.25) + swap * 0.2,
    );
    fx.scale.setScalar((portrait ? 0.88 : 1.21) * back * (1 + swap * 0.78));
    fx.scale.z *= 0.57 + swap * 0.44;
    fx.visible = back > 0.005;
    for (let j = 0; j < count; j++) {
      const b = bubbles[j];
      obj.position.set(b.x * W * (1 + swap), (((b.y + t * 0.029 * (1 + b.r)) % 1) - 0.5) * H, b.z);
      obj.scale.setScalar(b.r * (portrait ? 0.72 : 1) * (1 + swap * 1.2) * back);
      obj.updateMatrix();
      orb.setMatrixAt(j, obj.matrix);
    }
    orb.instanceMatrix.needsUpdate = true;
    orb.visible = back > 0;
    mist.visible = back > 0.005;
    mist.scale.setScalar((portrait ? 0.76 : 1.04) * (1 + swap * 0.77) * back);
    mist.rotation.z = 0.049 * Math.sin(t) + 0.13 * swap;
    mist.rotation.y = t * 0.11;
    mist.position.y = H * heroY + 0.09 * Math.sin(t * 2.2);
    // Material lighting and all geometry are preserved when scaling.
    render.render(scene, camera);
    if (!shop.classList.contains('ready')) {
      shop.classList.add('ready');
      hero.classList.add('ready');
    }
    if (!reduced && (u < 1 || switchTween?.isActive())) wake();
  }
  function wake() {
    if (!raf && active && !document.hidden && !shop.classList.contains('flat'))
      raf = requestAnimationFrame(frame);
  }
  size();
  new ResizeObserver(size).observe(canvas);
  new ResizeObserver(wake).observe(shop);
  new IntersectionObserver(
    ([entry]) => {
      active = entry.isIntersecting;
      wake();
    },
    { rootMargin: '140px' },
  ).observe(canvas);
  document.addEventListener('visibilitychange', wake);
  hero.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button,a')) return;
    drag = { x: e.clientX, angle: aim, last: e.clientX, time: e.timeStamp };
    velocity = 0;
    hero.setPointerCapture(e.pointerId);
  });
  hero.addEventListener('lostpointercapture', () => (drag = null));
  hero.addEventListener('pointermove', (e) => {
    if (drag) {
      aim = drag.angle + ((e.clientX - drag.x) * 9) / w;
      if (!reduced)
        velocity = Math.max(
          -17,
          Math.min(17, ((e.clientX - drag.last) * 9000) / w / Math.max(12, e.timeStamp - drag.time)),
        );
      drag.last = e.clientX;
      drag.time = e.timeStamp;
      wake();
    }
    if (reduced) return;
    targetYaw = e.clientX / w - 0.5;
    targetPitch = e.clientY / h - 0.5;
  });
  hero.addEventListener('pointerleave', () => (targetYaw = targetPitch = 0));
  addEventListener('scroll', wake, { passive: true });
  return {
    change(i, direction) {
      if (reduced || window.scrollY > h * 0.55) {
        switchTween?.kill();
        apply(i);
        spin = aim = flip = swap = velocity = 0;
        wake();
        return;
      }
      switchTween?.kill();
      velocity = 0;
      const state = { progress: 0 },
        initial = spin;
      let changed = false;
      switchTween = gsap.to(state, {
        progress: 1,
        duration: 0.88,
        ease: 'power2.inOut',
        onUpdate() {
          swap = Math.sin(PI * state.progress);
          spin = aim = initial * (1 - state.progress);
          flip = turn * Math.sign(direction || 1) * state.progress;
          if (!changed && state.progress > 0.42) {
            apply(i);
            changed = true;
          }
          wake();
        },
        onComplete() {
          flip = swap = 0;
          wake();
        },
      });
    },
    spin() {
      aim += reduced ? PI / 2 : turn;
      wake();
    },
  };
}
