import * as T from './vendor/three.module.min.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';

const PI = Math.PI;
const v = (...args) => new T.Vector3(...args);
const mix = T.MathUtils.lerp;

function texture(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  paint(g);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function solarCells() {
  return texture(768, 1024, (g) => {
    g.fillStyle = '#937958';
    g.fillRect(0, 0, 768, 1024);
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 20; j++) {
        g.save();
        g.translate(i * 128, j * 51.2);
        const grad = g.createLinearGradient(0, 0, 119, 50);
        grad.addColorStop(0, '#081336');
        grad.addColorStop(0.7, ['#253c72', '#12284f', '#152e5d', '#213d6a'][(23 * i + 7 * j) % 4]);
        grad.addColorStop(1, '#122043');
        g.fillStyle = grad;
        g.beginPath();
        for (const [x, y] of [
          [2, 6],
          [8, 1],
          [120, 1],
          [126, 6],
          [126, 45],
          [120, 50],
          [8, 50],
          [2, 45],
        ])
          g.lineTo(x, y);
        g.closePath();
        g.fill();
        g.fillStyle = '#b4ccef40';
        for (let x = 8; x < 126; x += 5) g.fillRect(x, 2, 0.8, 47);
        g.fillStyle = '#baa978';
        for (let x = 17; x < 116; x += 47) g.fillRect(x, 0, 1.3, 52);
        g.restore();
      }
  });
}

function satellite(normalMap) {
  const model = new T.Group();
  const wings = [];
  const surface = (color, metalness = 0.7, roughness = 0.3, map) =>
    new T.MeshStandardMaterial({ color, metalness, roughness, ...(map ? { map } : {}) });
  const gold = surface(0xffaf3c, 0.94, 0.26);
  const foil = surface(0xff9f25, 0.94, 0.304);
  foil.normalMap = normalMap;
  foil.normalScale.set(0.68, 0.68);
  const silver = surface(0xb6b9bf, 0.86, 0.315);
  const lacquer = surface(0xadb3bf, 0.788, 0.32);
  const titanium = surface(0x68707a, 0.95, 0.25);
  const shadow = surface(0x060b16, 0.52, 0.28);
  const lens = surface(0x010714, 0.91, 0.063);
  // The lens stacks extend beyond a flat specular highlight. Angle-dependent
  // Fresnel reflections trace the coated rim and an internal blue optical ghost.
  lens.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float fres=1.-abs(dot(normal,normalize(vViewPosition)));
      vec2 shine=normal.xy-vec2(-.063,.073);
      float spot=exp(-dot(shine,shine)*370.);
      float stripe=exp(-abs(shine.y+shine.x*.23)*76.)*exp(-abs(shine.x)*7.);
      outgoingLight+=vec3(.005,.046,.16)*(spot+.41*stripe)+fres*vec3(.014,.071,.18);
      #include <opaque_fragment>
    `,
    );
  };
  const glass = surface(0x3c73c0, 0.86, 0.12);
  const silicon = surface(0x98c4ff, 0.54, 0.263, solarCells());
  const cable = surface(0x171621, 0.78, 0.3);
  const fluting = surface(0x242637, 0.39, 0.39);
  const tag = surface(
    0xffffff,
    0.2,
    0.39,
    texture(768, 180, (g) => {
      g.fillStyle = '#f1f1ee';
      g.fillRect(0, 0, 768, 180);
      g.fillStyle = '#070e15';
      g.font = 'bold 124px sans-serif';
      g.fillText('VX—1', 20, 139);
      for (let i = 0; i < 40; i++) g.fillRect(436 + i * 8, 25, 2 + (i % 5), 127);
    }),
  );

  // Bake meshes by material on each articulated part.
  let parts = new Map();
  function add(material, geometry, x, y, z, rotation = [0, 0, 0]) {
    const q = rotation.isQuaternion ? rotation : new T.Quaternion().setFromEuler(new T.Euler(...rotation));
    geometry.applyMatrix4(new T.Matrix4().compose(v(x, y, z), q, v(1, 1, 1)));
    if (!parts.has(material)) parts.set(material, []);
    parts.get(material).push(geometry);
  }
  function bake(parent) {
    for (const [m, g] of parts) {
      const mesh = new T.Mesh(mergeGeometries(g.reverse()), m);
      // Front-to-back draw order limits fragment overdraw during the optical close-up.
      mesh.renderOrder = m === lens ? -9 : m === glass ? -8 : m === fluting ? -7 : m === shadow ? -6 : -1;
      parent.add(mesh);
      g.forEach((geo) => geo.dispose());
    }
    parts.clear();
  }
  const box = (m, x, y, z, w, h, d, r) => add(m, new T.BoxGeometry(w, h, d), x, y, z, r);
  const cylinder = (m, x, y, z, rad, h, r = [PI / 2, 0, 0], n = 44) =>
    add(m, new T.CylinderGeometry(rad, rad, h, n), x, y, z, r);
  function brace(m, start, end, r = 0.02) {
    const a = v(...start),
      b = v(...end),
      dir = b.clone().sub(a);
    cylinder(
      m,
      ...a.add(b).multiplyScalar(0.5).toArray(),
      r,
      dir.length(),
      new T.Quaternion().setFromUnitVectors(v(0, 1, 0), dir.normalize()),
      8,
    );
  }
  box(shadow, 0, 0, 0, 2.38, 1.99, 1.61);
  box(foil, 0, 0, 0, 2.42, 2, 1.65);
  box(lacquer, 0, 0, -0.87, 2.5, 2.11, 0.115);
  box(titanium, 0, 0, -0.96, 2.42, 2, 0.085);
  cylinder(gold, 0, 0, -1, 0.91, 0.08);
  cylinder(shadow, 0, 0, -1.05, 0.84, 0.12);
  cylinder(foil, 0, 0, -1.12, 0.59, 0.11);
  for (let i = 0; i < 24; i++) {
    const a = (i / 12) * PI;
    cylinder(silver, 0.878 * Math.sin(a), 0.878 * Math.cos(a), -1.05, 0.024, 0.04, undefined, 8);
  }

  for (const s of [-1, 1]) {
    box(silver, s * 1.225, 0, 0, 0.086, 2.09, 1.69);
    box(gold, s * 1.265, 0, 0, 0.03, 1.78, 1.49);
    for (const y of [-0.61, 0, 0.61]) box(foil, s * 1.29, y, 0, 0.07, 0.558, 1.445);
    box(silver, 0, s * 0.996, 0, 2.49, 0.082, 1.55);
    for (let i = -1; i < 2; i++) {
      box(foil, i * 0.75, s * 1.08, -0.13, 0.728, 0.12, 1.22);
      box(titanium, i * 0.75, s * 1.079, 0.637, 0.68, 0.107, 0.232);
    }
    for (const u of [-1, 1]) {
      box(silver, 0, s * 0.999, u * 0.807, 2.6, 0.087, 0.08);
      box(titanium, s * 1.217, u * 0.98, 0, 0.14, 0.127, 1.83);
      box(silver, s * 1.216, 0, u * 0.854, 0.12, 2.11, 0.083);
      box(gold, s * 0.97, u * 0.61, 0.868, 0.324, 0.646, 0.07);
      box(foil, s * 0.961, u * 0.609, 0.909, 0.314, 0.601, 0.08);
      for (let j = 0; j < 7; j++)
        cylinder(shadow, s * 1.21, j * 0.3 - 0.9, u * 0.901, 0.024, 0.013, undefined, 8);
      cylinder(titanium, s * 1.11, u * 0.891, 0.954, 0.092, 0.134);
      cylinder(lacquer, s * 1.11, u * 0.891, 1.031, 0.066, 0.044);
    }
    // Yokes, rotary couplers and deployed boom.
    const axis = [0, 0, PI / 2];
    cylinder(silver, s * 1.356, 0, 0, 0.393, 0.18, axis);
    cylinder(shadow, s * 1.496, 0, 0, 0.314, 0.184, axis);
    cylinder(gold, s * 1.587, 0, 0, 0.26, 0.12, axis);
    cylinder(titanium, s * 1.836, 0, 0, 0.082, 0.55, axis);
    cylinder(silver, s * 1.734, 0, 0, 0.125, 0.11, axis);
    for (const j of [-1, 1]) {
      brace(gold, [s * 1.65, j * 0.18, 0], [s * 2.091, j * 0.685, 0], 0.035);
      brace(silver, [s * 1.9, 0, 0], [s * 2.08, j * 0.644, 0], 0.026);
      box(lacquer, s * 2.056, j * 0.644, 0, 0.16, 0.135, 0.18);
    }
  }
  // Multispectral telescope and baffle.
  cylinder(titanium, 0, 0, 0.88, 0.905, 0.18);
  cylinder(silver, 0, 0, 0.997, 0.88, 0.067);
  cylinder(foil, 0, 0, 1.185, 0.78, 0.312);
  for (let i = 0; i < 16; i++) {
    const a = (i / 8) * PI;
    const x = Math.sin(a),
      y = Math.cos(a);
    cylinder(i % 2 ? titanium : silver, x * 0.785, y * 0.785, 1.18, 0.026, 0.354, undefined, 8);
    cylinder(shadow, x * 0.84, y * 0.84, 1.033, 0.021, 0.011, undefined, 8);
  }
  cylinder(lacquer, 0, 0, 1.37, 0.823, 0.096);
  cylinder(titanium, 0, 0, 1.498, 0.738, 0.23);
  cylinder(fluting, 0, 0, 1.565, 0.737, 0.127);
  // The lens front is also the optical origin of the survey transition.
  cylinder(shadow, 0, 0, 1.68, 0.707, 0.153, undefined, 128);
  cylinder(silver, 0, 0, 1.759, 0.723, 0.049, undefined, 128);
  cylinder(cable, 0, 0, 1.792, 0.681, 0.027, undefined, 128);
  cylinder(gold, 0, 0, 1.806, 0.631, 0.008, undefined, 128);
  for (let i = 0; i < 13; i++)
    cylinder(i % 2 ? shadow : fluting, 0, 0, 1.816 + i * 0.003, 0.624 - i * 0.017, 0.012, undefined, 128);
  cylinder(glass, 0, 0, 1.857, 0.398, 0.014, undefined, 128);
  cylinder(lens, 0, 0, 1.874, 0.383, 0.024, undefined, 128);
  // Anti-reflection coated, shallow aspheric front element.
  const contour = [];
  for (let i = 0; i <= 26; i++) contour.push(new T.Vector2((0.375 * i) / 26, 1.921 - 0.032 * (i / 26) ** 2));
  add(lens, new T.LatheGeometry(contour.reverse(), 112), 0, 0, 0, [PI / 2, 0, 0]);
  for (let i = 0; i < 36; i++) {
    const a = (PI * i) / 18;
    const c = Math.cos(a),
      s = Math.sin(a);
    cylinder(i % 3 ? shadow : titanium, 0.699 * c, 0.699 * s, 1.787, 0.011, 0.014, undefined, 6);
    box(i % 6 ? fluting : gold, 0.743 * c, 0.743 * s, 1.545, 0.025, 0.016, 0.111, [0, 0, a]);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const y = 0.141 * i - 0.496;
      cylinder(shadow, 1.093 * s, y, 0.982, 0.05, 0.106, undefined, 16);
      cylinder(i % 3 ? silver : gold, 1.093 * s, y, 1.037, 0.034, 0.021, undefined, 12);
      cylinder(cable, 1.093 * s, y, 1.049, 0.021, 0.008, undefined, 6);
    }
    for (let i = 0; i < 4; i++) {
      const y = 0.087 * i - 0.41;
      const path = new T.CatmullRomCurve3([
        v(s * 1.32, y, -0.55),
        v(s * 1.44, y, -0.372),
        v(s * 1.56, y - 0.084, 0.168),
        v(s * 1.671, y - 0.02, 0.439),
        v(s * 1.914, y * 0.41, 0.245),
        v(s * 2.08, y * 0.38, 0.065),
      ]);
      add(i === 2 ? gold : cable, new T.TubeGeometry(path, 15, 0.018, 6, false), 0, 0, 0);
    }
  }

  // Star tracker, antennae, radiators, identification plates.
  for (const x of [-0.95, 0.916]) {
    box(shadow, x, 1.21, -0.51, 0.446, 0.271, 0.49);
    box(lacquer, x, 1.346, -0.51, 0.465, 0.05, 0.51);
    cylinder(gold, x, 1.207, -0.232, 0.119, 0.105);
    cylinder(titanium, x, 1.207, -0.156, 0.084, 0.144);
    cylinder(lens, x, 1.207, -0.079, 0.079, 0.015);
    brace(silver, [x, 1.37, -0.566], [x * 1.355, 2.408, -0.626], 0.011);
    brace(gold, [x, 1.37, -0.566], [x * 1.088, 1.61, -0.58], 0.024);
  }
  box(foil, 0, 1.205, -0.465, 1.267, 0.2, 0.8);
  cylinder(silver, -0.185, 1.382, -0.45, 0.363, 0.217, [0, 0, 0]);
  cylinder(lacquer, -0.185, 1.533, -0.45, 0.325, 0.125, [0, 0, 0]);
  box(lacquer, 0, -1.199, -0.05, 1.963, 0.127, 1.291);
  for (let i = 0; i < 14; i++) box(titanium, -0.904 + 0.14 * i, -1.327, -0.05, 0.044, 0.138, 1.198);
  box(tag, 0, 0.946, 0.963, 0.852, 0.178, 0.017);
  box(tag, 0.1, 1.166, 0.2, 0.884, 0.192, 0.032, [-PI / 2, 0, 0]);
  bake(model);
  for (const sign of [-1, 1]) {
    const hinge = new T.Group();
    model.add(hinge);
    hinge.position.x = sign * 2.078;
    wings.push({ hinge, sign });
    for (let i = 0; i < 3; i++) {
      const x = sign * (i * 1.643 + 0.822);
      box(shadow, x, 0, 0, 1.592, 2.04, 0.057);
      for (const row of [-1, 0, 1]) {
        box(titanium, x, row * 0.511, 0.051, 1.58, 0.015, 0.013);
        box(gold, x + 0.733, row * 0.511, 0.056, 0.069, 0.021, 0.013);
        for (const y of [-0.438, 0.438]) box(fluting, x + y, row * 0.511, -0.061, 0.026, 0.87, 0.028);
      }
      for (const s of [-1, 1]) {
        box(silicon, x, 0, s * 0.033, 1.555, 2.003, 0.009);
        box(silver, x, 0.999 * s, 0, 1.6, 0.027, 0.085);
        box(titanium, x + s * 0.788, 0, 0, 0.025, 2.04, 0.079);
        box(gold, x + s * 0.786, 0.698 * s, 0, 0.076, 0.183, 0.092);
        box(lacquer, x + s * 0.81, 0.948 * s, 0, 0.078, 0.115, 0.108);
        brace(silver, [x + s * 0.706, -0.98, -0.051], [x - s * 0.706, 0.98, -0.051], 0.014);
      }
    }
    bake(hinge);
  }
  return { model, wings };
}

const ramp = (a, b, t) => T.MathUtils.smoothstep(t, a, b);

// The orbital plate supplies both the visible surface and the PBR reflection probe.
// A separate atmosphere integrates the sun halo, the shadow boundary and drifting clouds.
function orbitalSky(map) {
  const uniforms = {
    earth: { value: map },
    screenSize: { value: new T.Vector2() },
    clock: { value: 0 },
    travel: { value: 0 },
    exposure: { value: 0 },
    pan: { value: 0 },
  };
  const shader = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      varying vec2 coord;
      void main(){coord=uv; gl_Position=vec4(position.xy,.9999,1.);}
    `,
    fragmentShader: `
      varying vec2 coord;
      uniform sampler2D earth;
      uniform vec2 screenSize;
      uniform float travel,exposure,clock,pan;
      float hash(vec2 p){
        vec3 a=fract(vec3(p.xy,p.x)*.1031);
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
      }
      void main(){
        float aspect=screenSize.x/screenSize.y;
        float portrait=1.-smoothstep(.75,1.25,aspect);
        vec2 uv=coord-.5;
        float lean=travel*.14;
        vec2 fit=vec2(min(1.,(.29+.71*min(1.,aspect*.5))),min(1.,2./aspect));
        uv=mat2(cos(lean),sin(lean)*2.,-sin(lean)*.5,cos(lean))*(uv*fit)*(1.-.285*travel);
        uv+=vec2(mix(.5,.605,portrait)+pan+.023*travel,.594+.045*portrait+.101*travel);
        float edge=.559-.367*(uv.x-.64)*(uv.x-.64)-uv.y;
        vec3 rgb=texture2D(earth,clamp(uv,vec2(.0001),vec2(.9999))).rgb;
        float daylight=smoothstep(.22,.96,uv.x+exposure*.19-travel*.064);
        rgb*=.52+.58*daylight;
        float shadow=1.-smoothstep(-.4,.15,uv.x-edge*.34-.42*(1.-exposure));
        rgb*=mix(vec3(1.),vec3(.29,.46,.61),shadow);
        // Spectral amber points in the night sector survive the change of exposure.
        rgb+=vec3(3.4,1.26,.251)*max(0.,rgb.r-rgb.b)*(.68+shadow);
        vec2 cloud=uv*vec2(112.,192.)+vec2(clock*.013-travel*.25,0.);
        float layer=noise(cloud)*.68+noise(cloud*3.)*.32;
        float moisture=smoothstep(.5,.97,layer)*smoothstep(.012,.13,edge);
        rgb+=moisture*vec3(.039,.05,.077)*(.22+daylight*.64);
        float haze=exp(-abs(edge)*30.)*(.46+.76*daylight);
        rgb+=vec3(.011,.072,.237)*haze;
        vec2 delta=(uv-vec2(.792,.551+(exposure-.67)*.014))*vec2(2.,1.);
        float d=length(delta);
        float flare=(.37+.63*exposure)*(1.-smoothstep(.05,.87,travel));
        float glare=exp(-d*10.)*.28+exp(-d*42.)*1.1+exp(-d*185.)*4.3;
        glare+=exp(-abs(delta.y)*460.)*exp(-abs(delta.x)*9.)*.66;
        rgb+=vec3(1.,.559,.249)*glare*flare;
        vec2 grid=uv*vec2(570.,285.);
        float star=smoothstep(.996,1.,hash(floor(grid)))*max(0.,1.-length(fract(grid)-.5)*4.);
        rgb+=vec3(.61,.71,1.)*star*smoothstep(.0,.018,-edge)*.45;
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), shader);
  mesh.renderOrder = -12;
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

export async function makeScene(canvas, stage) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const lite =
    navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4 || navigator.connection?.saveData;
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !lite,
    powerPreference: 'high-performance',
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(29, 1, 0.025, 100);
  const loader = new T.TextureLoader();
  const [normal, earth] = await Promise.all(
    ['textures/mli-normal.jpg', 'images/terminator.webp'].map((url) =>
      loader.loadAsync(new URL('../assets/' + url, import.meta.url).href),
    ),
  );
  earth.colorSpace = T.SRGBColorSpace;
  const sky = orbitalSky(earth);
  scene.add(sky.mesh);
  const probe = texture(1024, 512, (g) => {
    g.drawImage(earth.image, 0, 0, 1024, 512);
    // Specular highlight along Earth's limb on bevels and lens coatings.
    g.globalCompositeOperation = 'screen';
    g.filter = 'brightness(210%)';
    g.drawImage(earth.image, 0, 0, 1024, 512);
    g.fillStyle = '#ffebcc';
    g.fillRect(800, 200, 12, 39);
    g.fillStyle = '#9ddaff';
    g.fillRect(218, 266, 48, 3);
  });
  probe.mapping = T.EquirectangularReflectionMapping;
  scene.environment = probe;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.862;
  const { model, wings } = satellite(normal);
  scene.add(model);
  const sun = new T.DirectionalLight(0xffe6c6, 4.35);
  const blue = new T.DirectionalLight(0x86bdff, 1.7);
  const rim = new T.DirectionalLight(0xc8e5ff, 4.5);
  for (const l of [sun, blue, rim]) {
    scene.add(l);
    l.target = model;
  }
  renderer.shadowMap.enabled = !lite;
  if (!lite) {
    renderer.shadowMap.type = T.PCFShadowMap;
    model.traverse((o) => {
      if (o.isMesh) o.castShadow = o.receiveShadow = true;
    });
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -4.6, right: 4.6, top: 4.6, bottom: -4.6, far: 28, near: 0.1 });
    sun.shadow.normalBias = 0.007;
    sun.shadow.bias = -0.00015;
  }
  const hotspots = Array.from(stage.querySelectorAll('.pin'));
  const aperture = stage.querySelector('.aperture');
  const anchors = [
    [model, v(0, 0, 1.91)],
    [model, v(1.25, 0.78, 0.5)],
    [wings[0].hinge, v(-1.26, 0.24, 0.051)],
  ];
  let w,
    h,
    small,
    active = false,
    frame = 0,
    last = 0,
    mode = 0,
    focus = 0,
    p = 0,
    drag,
    spin = 0,
    tilt = 0,
    mx = 0,
    my = 0,
    dirty = true;
  const smoothed = [];
  const point = new T.Vector3(),
    rimPoint = new T.Vector3();
  const started = performance.now();
  function draw(t) {
    frame = 0;
    if (!active || document.hidden || p >= 3.075) return;
    const dt = t - last;
    if (!dirty && !reduced.matches && dt < (lite ? 31 : 15)) {
      frame = requestAnimationFrame(draw);
      return;
    }
    last = t;
    const still = reduced.matches;
    const time = still ? 0 : (t - started) / 1000;
    const dawn = still ? 1 : ramp(-0.3, 1.65, time);
    const separate = ramp(0, 1.12, p);
    const align = ramp(1.65, 2.52, p);
    const zoom = ramp(2.24, 3.265, p);
    const turn = 1 - align;
    const orbit = still ? 0 : Math.sin(time * 0.49) * 0.026;
    const fly = [
      [0.127, -0.48, small ? -0.202 : 0.133, 0.925, 0.058],
      [-0.235, 0.89, 0.16, 0.92, -0.26],
      [0.31, -2.62, 0.206, 0.84, 0.127],
    ][mode];
    const observe = [
      [0.116, -0.587, 0.114, 1.05, 0.315],
      [0.546, -1.082, -0.117, 1.263, 0.29],
      [-0.202, 0.131, -0.057, 0.86, -0.069],
    ][focus];
    const heroUnit = 10.347 * camera.aspect;
    const heroSize = small ? Math.min(heroUnit / 8.31, 0.81) : Math.min(heroUnit / 15.52, 1.09);
    const viewSize = small ? Math.min(heroUnit / 8.13, 0.862) : Math.min(heroUnit / 15.14, 1.28);
    // Smooth only human input. The orbital path follows the scroll position exactly.
    const manual = [fly[0], fly[1], fly[2], fly[3], fly[4], ...observe, spin + mx * 0.108, tilt + my * 0.1];
    manual.forEach(
      (value, i) =>
        (smoothed[i] = mix(
          smoothed[i] ?? value,
          value,
          still || drag ? 1 : 1 - Math.exp(-Math.min(dt, 180) * 0.0068),
        )),
    );
    const blend = (i) => mix(smoothed[i], smoothed[i + 5], separate);
    const sweep = still ? 0 : Math.sin(separate * PI);
    model.rotation.set(
      (blend(0) + smoothed[11] + orbit + sweep * 0.23) * turn,
      (blend(1) + smoothed[10] + orbit - 0.71 * sweep - (1 - dawn) * 0.14) * turn,
      (blend(2) + sweep * 0.39 + orbit * 0.4) * turn,
      'ZXY',
    );
    model.scale.setScalar(mix(mix(heroSize, viewSize, separate) * blend(3), 1, align));
    model.position.set(
      heroUnit * (small ? 0 : mix(-0.041, 0, separate)) * turn,
      (10.347 * (small ? mix(0.132, 0.156, separate) : mix(0.115, 0.103, separate)) + orbit) * turn,
      0,
    );
    for (const { hinge, sign } of wings) hinge.rotation.y = sign * (blend(4) + sweep * 0.31) * turn;
    const orbitDistance = mix(21.3 - 1.3 * dawn, 18.55, separate) - 3.4 * sweep;
    // Moving the optical centre to within a fraction of a metre fills the frame with the pupil.
    const gap = 0.61 / Math.hypot(1, camera.aspect);
    camera.position.z = 1.92 + Math.exp(mix(Math.log(orbitDistance - 1.92), Math.log(gap), zoom));
    camera.updateMatrixWorld();
    const travel = ramp(0.015, 2.5, p);
    Object.assign(sky.uniforms.clock, { value: time });
    sky.uniforms.travel.value = travel;
    sky.uniforms.pan.value = mx * 0.009;
    sky.uniforms.exposure.value = 0.22 + 0.78 * dawn;
    scene.environmentIntensity = 0.23 + 0.712 * dawn - 0.43 * align;
    scene.environmentRotation.set(0.045 + travel * 0.37, 0.09 - 0.89 * travel + orbit, 0.013);
    sun.position.set(6.6 - 10 * travel, 6 - 4 * travel, 2.7 + 5 * travel).add(model.position);
    sun.intensity = 0.7 + 3.45 * dawn + 0.76 * sweep - 1.6 * align;
    blue.position.set(-5.4, -3.3, 3.9).add(model.position);
    blue.intensity = 1.04 - 0.28 * travel;
    rim.position.set(2.6, -2.1, -3.7).add(model.position);
    renderer.render(scene, camera);
    if (p > 0.51 && p < 1.95) {
      anchors.forEach(([object, local], i) => {
        point.copy(local).applyMatrix4(object.matrixWorld).project(camera);
        const x = (point.x * 0.5 + 0.5) * w,
          y = (0.5 - 0.5 * point.y) * h;
        const el = hotspots[i];
        el.style.setProperty('--pin-flip', y < 95 ? 1 : 0);
        el.hidden = x < 24 || x > w - 24 || y < 30 || y > h * 0.64;
        el.style.left = x + 'px';
        el.style.top = y + 'px';
      });
    }
    if (p >= 2.46) {
      point.set(0, 0, 1.92).applyMatrix4(model.matrixWorld).project(camera);
      rimPoint.set(0.375, 0, 1.92).applyMatrix4(model.matrixWorld).project(camera);
      const radius = Math.abs(rimPoint.x - point.x) * w * 0.5;
      aperture.style.clipPath =
        'circle(' +
        radius +
        'px at ' +
        (point.x * 0.5 + 0.5) * 100 +
        '% ' +
        (0.5 - 0.5 * point.y) * 100 +
        '%)';
    }
    if (!stage.classList.contains('lit')) stage.classList.add('lit');
    dirty = false;
    if (!still) frame = requestAnimationFrame(draw);
  }
  function update() {
    dirty = true;
    if (active && !frame) frame = requestAnimationFrame(draw);
  }
  function resize() {
    w = stage.clientWidth;
    h = stage.clientHeight;
    small = w / h < 1.02;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    sky.uniforms.screenSize.value.set(w, h);
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, lite ? 1 : 1.55, Math.sqrt(((lite ? 1.33 : 2.26) * 1e6) / (w * h))),
    );
    renderer.setSize(w, h, false);
    update();
  }
  new IntersectionObserver(([e]) => {
    active = e.isIntersecting;
    update();
  }).observe(stage);
  new ResizeObserver(resize).observe(stage);
  resize();
  document.addEventListener('visibilitychange', update);
  reduced.addEventListener('change', update);
  canvas.addEventListener('pointerdown', (e) => {
    drag = [e.clientX, e.clientY, spin, tilt];
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('lostpointercapture', () => (drag = null));
  // A horizontal rotation must not consume the next tap as a fling stop.
  canvas.addEventListener('touchmove', (e) => {
    if (!drag || !e.cancelable || e.touches.length !== 1) return;
    const finger = e.touches[0];
    if (Math.abs(finger.clientX - drag[0]) > Math.abs(finger.clientY - drag[1]) * 1.5)
      e.preventDefault();
  }, { passive: false });
  stage.addEventListener('pointermove', (e) => {
    if (drag) {
      spin = drag[2] + (e.clientX - drag[0]) * 0.009;
      tilt = drag[3] + (e.clientY - drag[1]) * 0.007;
    } else if (!reduced.matches && e.pointerType === 'mouse') {
      mx = e.clientX / w - 0.5;
      my = e.clientY / h - 0.5;
    }
    update();
  });
  return {
    scroll(next) {
      if (p > 0.58 !== next > 0.58) spin = tilt = 0;
      p = next;
      update();
    },
    view(index) {
      mode = index;
      spin = tilt = 0;
      update();
    },
    detail(index) {
      focus = index;
      spin = tilt = 0;
      update();
    },
  };
}
