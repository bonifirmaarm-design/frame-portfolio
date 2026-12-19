import * as T from './vendor/three.module.min.js';

const vertexShader = `
varying vec2 vUV;
varying vec3 world;
varying float elevation;
uniform float atlas;
void main(){
 vUV=uv;
 vec4 point=modelMatrix*vec4(position,1.);
 elevation=point.y;
 point.y=mix(point.y,point.y*.23+3.1,atlas);
 world=point.xyz;
 gl_Position=projectionMatrix*viewMatrix*point;
}`;

const fragmentShader = `
uniform sampler2D rocks,weather;
uniform float sun,clock,cloud,atlas;
varying vec2 vUV;
varying vec3 world;
varying float elevation;
float contours(float a,float density){
 float v=a*density;
 float aa=max(.00001,fwidth(v));
 return (1.-smoothstep(.0,.92,abs(fract(v+.5)-.5)/aa))*(1.-smoothstep(.21,.56,aa));
}
vec3 chart(vec3 c,vec3 norm){
 float contour=contours(elevation,3.8);
 float indexContour=contours(elevation,.76);
 float grid=contours(world.x,.5)+contours(world.z,.5);
 vec3 cold=vec3(.69,.75,.73), paper=vec3(.956,.945,.884);
 vec3 ink=vec3(.13,.25,.23);
 float shadow=smoothstep(.04,.77,c.b)*.58+(.57*norm.y-.67*norm.x)*.42;
 vec3 outc=mix(cold,paper,shadow);
 outc=mix(outc,ink,.21*contour+.32*indexContour+.08*grid);
 float edge=min(min(vUV.x,1.-vUV.x),min(vUV.y,1.-vUV.y));
 return mix(paper,outc,smoothstep(.005,.14,edge));
}
// Integrate drifting densities along the eye ray. The cloud bank thickens
// through the saddle and clears gradually above the snow line.
float bank(vec3 p){
 vec2 uv=vec2(p.x-.18*p.z,p.z*.77+p.y*.92);
 vec2 turbulence=texture2D(weather,uv*.065+vec2(-clock*.006,0.)).xy;
 float thickness=.45+.45*cloud;
 float height=p.y-4.57-(turbulence.x-.47)*2.1-.94*cloud;
 return (turbulence.y*.73+.27)*exp(-height*height/thickness);
}
void main(){
 vec3 n=normalize(cross(dFdx(world),dFdy(world)));
 vec3 c=texture2D(rocks,vUV).rgb;
 vec3 contour=chart(c,n);
 if(atlas>.999){gl_FragColor=vec4(contour,1.);return;}
 vec3 sight=world-cameraPosition;
 float d=length(sight);
 vec3 ray=sight/d;
 vec3 L=normalize(vec3(-.69+.87*sun,.04+sun*.44,-1.));
 float scatter=max(0.,dot(ray,L));
 float fog=1.-exp(-.031*max(d-10.,0.)-.043*max(-world.z,0.));
 vec3 amber=vec3(1.,.51,.19);
 vec3 glow=mix(amber,vec3(1.,.90,.73),sun);
 float ice=smoothstep(.23,.71,c.b);
 float shade=dot(n,L)*.5+.5;
 // Wind-scoured exposed snow turns pearly as the sun moves overhead.
 vec2 strata=texture2D(weather,vec2(world.x*3.3+world.y,world.z*1.6)+world.y*.93).xy;
 c*=.93+(.15*strata.y-.07)+.12*sun;
 c=mix(c,c*vec3(.86,.95,1.05)+vec3(.017,.039,.061),1.-sun);
 c+=pow(shade,2.)*glow*(.12+.15*ice)*(.77+.23*strata.x);
 c+=ice*max(0.,.5-sun)*vec3(.24,.025,-.09);
 c*=.92+.19*texture2D(weather,vUV*290.).r;
 // Secondary projection along the visible faces resolves wind slabs, dark
 // fissures and powder even where the original plan-view chart is edge-on.
 vec2 rockUV=vec2(world.x+.33*world.z,.39*world.z-world.y);
 float grain=texture2D(rocks,.15*rockUV+vec2(.4,1.48)).b;
 float fine=texture2D(weather,rockUV*1.72).g;
 float closeup=1.-smoothstep(3.,16.,d);
 vec3 fissure=texture2D(rocks,rockUV*.31+vec2(.48,.74)).rgb;
 float fracture=clamp(1.09-.76*grain+.43*(.5-fine),.0,1.);
 c=c*(.96+.38*(fine-.5)*closeup+.24*(grain-.5));
 c=mix(c,fissure*vec3(.76,.89,1.04),fracture*closeup*.41);
 vec2 q=world.xz;
 float foot=min(min(distance(q,vec2(.75,-.125)),distance(q,vec2(.5,-.125))),
   min(distance(q,vec2(.375,0.)),distance(q,vec2(.25,.0625))));
 c*=.47+.53*smoothstep(.017,.049,foot);
 float rim=pow(scatter,12.);
 vec3 air=mix(vec3(.58,.68,.77),vec3(1.,.76,.56),rim);
 c=mix(c,air,min(.95,fog+.012));
 float rho=.0;
 #ifdef LITE
 rho=bank(mix(cameraPosition,world,.56))*.54+bank(mix(cameraPosition,world,.9))*.46;
 #else
 for(int i=1;i<=5;i++)rho+=bank(mix(cameraPosition,world,float(i)*.19))*.2;
 #endif
 float alpha=1.-exp(-(.134+1.6*cloud)*rho*min(11.,d));
 // Moving cloud volume, soft backward illumination and forward scattering.
 vec3 mist=mix(vec3(.71,.79,.84),vec3(1.,.87,.74),rim);
 c=mix(c,mist,alpha*.88);
 c+=glow*(.41*pow(scatter,31.)+.42*pow(scatter,115.));
 c=mix(c,vec3(.025,.051,.081),.48*smoothstep(1.7,8.,world.z));
 gl_FragColor=vec4(mix(c,contour,atlas),1.);
}`;

// Two periodic value-noise channels. A single bilinear fetch yields both the
// density and the vertical distortion of the cloud volume.
function weatherMap() {
  const w = 256,
    buf = new Uint8Array(w * w * 4);
  let seed = 10572;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let c = 0; c < 2; c++) {
    const out = new Float32Array(w * w);
    for (let n = 4, gain = 0.56; n <= w; n *= 2, gain *= 0.56) {
      const tiles = Float32Array.from({ length: n * n }, rand);
      const get = (x, y) => tiles[(x % n) + (y % n) * n];
      for (let i = 0; i < w * w; i++) {
        const x = ((i % w) * n) / w,
          y = (Math.floor(i / w) * n) / w,
          a = Math.floor(x),
          b = Math.floor(y);
        const u = T.MathUtils.smoothstep(x - a, 0, 1),
          v = T.MathUtils.smoothstep(y - b, 0, 1);
        const row = (t) => get(a, t) * (1 - u) + get(a + 1, t) * u;
        out[i] += gain * (row(b) * (1 - v) + row(b + 1) * v - 0.5);
      }
    }
    out.forEach((v, i) => (buf[i * 4 + c] = T.MathUtils.clamp((v * 1.38 + 0.5) * 255, 0, 255)));
  }
  const m = new T.DataTexture(buf, w, w);
  m.wrapS = m.wrapT = T.RepeatWrapping;
  m.magFilter = T.LinearFilter;
  m.minFilter = T.LinearMipmapLinearFilter;
  m.generateMipmaps = true;
  m.needsUpdate = true;
  return m;
}
// Build two levels of detail from the same relief. The UV axis follows the
// north-to-south rows of the binary grid and of the baked sunlight map.
function buildRange(heights, step) {
  const geo = new T.PlaneGeometry(32, 21.25, 512 / step, Math.floor(341 / step));
  const { position, uv } = geo.attributes;
  for (let i = 0, p = 0; i < 342; i += step) {
    for (let j = 0; j <= 512; j += step, p++) {
      position.setXYZ(p, j / 16 - 16, heights[i * 513 + j] / 5000 - 3, i / 16 - 9);
      uv.setXY(p, j / 512, i / 341.33333);
    }
  }
  return geo;
}

// Replace the central 4 × 3 km patch with a finer sample of the same
// continuous terrain function. Match edge rows to keep both LODs watertight.
function highRange(grid, fine, step) {
  const terrain = buildRange(grid, step);
  const patch = new T.PlaneGeometry(4, 3, 192, 144),
    p = terrain.attributes.position;
  const indices = [];
  const ix = terrain.index.array;
  for (let i = 0; i < ix.length; i += 6) {
    const a = ix[i],
      x = p.getX(a),
      z = p.getZ(a);
    if (x < -2 || x >= 2 || z < -1 || z >= 2) for (let k = 0; k < 6; k++) indices.push(ix[i + k]);
  }
  terrain.setIndex(indices);
  const delta = step * 3;
  for (let j = 0; j <= 144; j++)
    for (let i = 0; i <= 192; i++) {
      const k = i + j * 193,
        x = i / 48 - 2,
        z = j / 48 - 1;
      let h = fine[k];
      if (i === 0 || i === 192 || j === 0 || j === 144) {
        const v = j % delta,
          u2 = i % delta;
        if (v) h = T.MathUtils.lerp(fine[k - 193 * v], fine[k + 193 * (delta - v)], v / delta);
        else if (u2) h = T.MathUtils.lerp(fine[k - u2], fine[k + delta - u2], u2 / delta);
      }
      patch.attributes.position.setXYZ(k, x, h / 5000 - 3, z);
      patch.attributes.uv.setXY(k, (x + 16) / 32, (z + 9) / 21.33333333);
    }
  return [terrain, patch];
}
const V = (...v) => new T.Vector3(...v);
const curve = (points) => new T.CatmullRomCurve3(points.map((x) => V(...x)));
const smooth = (t, a, b) => T.MathUtils.smoothstep(t, a, b);

// Tiny expedition party modelled from tapered body segments, shells, helmets,
// packs and ice tools. Instance all limb geometry in a single draw call.
function ropeTeam() {
  const group = new T.Group();
  const joints = new T.InstancedMesh(new T.SphereGeometry(1, 7, 5), new T.MeshLambertMaterial(), 72);
  let n = 0;
  function part(mid, scale, color, angle = 0, z = 0) {
    const m = new T.Matrix4().compose(
      V(...mid),
      new T.Quaternion().setFromEuler(new T.Euler(angle, 0, z)),
      V(...scale),
    );
    joints.setMatrixAt(n, m);
    joints.setColorAt(n++, new T.Color(color));
  }
  const positions = [
    [0.75, 7.34, -0.125],
    [0.5, 7.287, -0.125],
    [0.375, 7.237, 0],
    [0.25, 7.13, 0.0625],
  ];
  const rope = [];
  positions.forEach(([x, y, z], i) => {
    const p = (a, b, c) => [x + a, y + b, z + c],
      r = i % 2 ? -1 : 1;
    const dark = 0x142232,
      jacket = [0xff591b, 0xf8a412, 0xe04417, 0x296687][i];
    part(p(0.005, 0.064, 0), [0.018, 0.032, 0.018], jacket, 0, -0.27);
    part(p(0.012, 0.097, 0), [0.011, 0.013, 0.012], dark);
    part(p(0.012, 0.106, 0), [0.012, 0.009, 0.014], 0xe9e1d3);
    part(p(-0.015, 0.071, 0), [0.013, 0.028, 0.018], dark, 0, -0.38);
    for (const side of [-1, 1]) {
      part(p(side * 0.008, 0.031, side * 0.008), [0.008, 0.026, 0.008], dark, 0, -side * 0.42 * r);
      part(p(side * r * 0.018 + 0.003, 0.005, side * 0.01), [0.011, 0.006, 0.009], 0x111921);
      part(
        p(0.009 + side * 0.008, 0.063, side * 0.018),
        [0.006, 0.021, 0.006],
        jacket,
        0,
        0.4 * r * side,
      );
    }
    part(p(0.028, 0.035, 0.02), [0.0015, 0.038, 0.0015], 0x303a44, 0, 0.3);
    if (i) {
      const a = rope.at(-1),
        b = V(...p(0, 0.049, 0));
      rope.push(
        a
          .clone()
          .lerp(b, 0.5)
          .add(V(0, -0.025, 0)),
      );
    }
    rope.push(V(...p(0, 0.049, 0)));
  });
  joints.count = n;
  group.add(
    joints,
    new T.Mesh(
      new T.TubeGeometry(new T.CatmullRomCurve3(rope), 36, 0.0018, 4),
      new T.MeshBasicMaterial({ color: 0xe75a15 }),
    ),
  );
  return group;
}

function spindrift(lite) {
  const a = Float32Array.from({ length: (lite ? 380 : 1150) * 3 }, () => Math.random() - 0.5);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(a, 3));
  const mat = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 }, power: { value: 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
  uniform float clock,power;varying float fade;
  void main(){
   vec3 p=position;
   p.x=fract(p.x+clock*(.095+position.z*.06))-.5;
   p.y+=.04*sin(8.*p.x+position.z*21.+clock);
   vec4 eye=modelViewMatrix*vec4(p*vec3(4.,2.,3.),1.);
   gl_Position=projectionMatrix*eye;
   fade=power*(.15+.7*position.z*position.z)*smoothstep(.16,1.3,-eye.z);
   gl_PointSize=clamp(2.4/(-eye.z),1.,4.);
  }`,
    fragmentShader: `varying float fade;void main(){gl_FragColor=vec4(1.,.97,.94,fade*(1.-smoothstep(.15,.5,length(gl_PointCoord-.5))));}`,
  });
  const particles = new T.Points(geo, mat);
  particles.frustumCulled = false;
  return particles;
}

// Coordinates in the stylised model. These illustrative lines must never be
// confused with geographic route data or used to plan a real ascent.
const routes = [
  [
    [-2.8, 5.75],
    [-2.63, 4.55],
    [-1.28, 3.97],
    [-1.02, 3.2],
    [-1.12, 2.38],
    [-0.3, 1.85],
    [0.25, 0.78],
    [0.75, -0.125],
  ],
  [
    [6.2, 4.2],
    [5.5, 4.2],
    [4.3, 3.5],
    [4.62, 2.9],
    [3.6, 2.6],
    [3.75, 1.98],
    [2.5, 0.9],
    [2.25, -0.47],
  ],
  [
    [-8.5, 3.65],
    [-8.3, 2.7],
    [-7.55, 2.1],
    [-7.7, 1.45],
    [-6.3, 0.51],
    [-6.52, -0.41],
    [-6.05, -1.15],
    [-7, -2.36],
  ],
];
export async function landscape(root, reduced) {
  const canvas = root.querySelector('canvas'),
    gl = canvas.getContext('webgl2', { alpha: true, antialias: false });
  if (!gl) return;
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true });
  const gpu = gl.getExtension('WEBGL_debug_renderer_info');
  const soft = gpu && /swiftshader|llvmpipe/i.test(gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL));
  const weak =
    (navigator.deviceMemory || 8) <= 4 ||
    navigator.hardwareConcurrency < 5 ||
    navigator.connection?.saveData;
  const lite = weak || soft;
  const [data, detail, rocks] = await Promise.all([
    fetch('./assets/models/height.bin').then((r) => r.arrayBuffer()),
    fetch('./assets/models/summit.bin').then((r) => r.arrayBuffer()),
    new T.TextureLoader().loadAsync(
      weak ? './assets/textures/rock-compact.webp' : './assets/textures/rock.webp',
    ),
  ]);
  rocks.flipY = false;
  rocks.wrapT = rocks.wrapS = T.MirroredRepeatWrapping;
  rocks.anisotropy = Math.min(lite ? 1 : 4, renderer.capabilities.getMaxAnisotropy());
  const grid = new Uint16Array(data),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.04, 110);
  const uniforms = {
    rocks: { value: rocks },
    weather: { value: weatherMap() },
    sun: { value: 0 },
    clock: { value: 0 },
    cloud: { value: 0 },
    atlas: { value: 0 },
  };
  const material = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    defines: lite ? { LITE: 1 } : {},
  });
  for (const geo of highRange(grid, new Uint16Array(detail), lite ? 2 : 1))
    scene.add(new T.Mesh(geo, material));
  const background = new T.Group();
  const low = buildRange(grid, 4);
  for (const [x, y, z, s, h] of [
    [-11, -4.49, -14, 1.04, 1.05],
    [8, -5.27, -24, 1.27, 1.28],
    [-9, -8.93, -39, 1.48, 1.61],
    [24, -6.68, -50, 2.5, 1.26],
  ]) {
    const b = new T.Mesh(low, material);
    b.scale.set(s, h, 0.91);
    b.position.set(x, y, z);
    background.add(b);
  }
  const key = new T.DirectionalLight(0xffe6c1, 2.5);
  key.position.set(-2, 3, -2);
  scene.add(key, new T.HemisphereLight(0xfffafa, 0xb0cbdf, 1.9));
  const party = ropeTeam(),
    snow = spindrift(lite);
  scene.add(background, party, snow);
  const views = curve([
    [0, 7.3, 17],
    [-1.7, 6.74, 13.43],
    [-4.2, 5.62, 8],
    [-4.04, 4.89, 3.6],
    [-3.73, 5.31, 0.82],
    [-2.18, 6.25, 1.61],
    [-0.7, 7.48, 3.14],
    [1.13, 7.48, 2.45],
    [2.87, 8.48, 3.22],
    [2.98, 12.31, 4.48],
    [0, 20, 3.21],
  ]);
  const aim = curve([
    [0, 6.42, 0],
    [0, 6.03, 0],
    [-1.45, 5.68, 0],
    [-2.08, 5.11, -0.6],
    [-1.25, 5.94, -1.15],
    [-0.22, 6.49, -0.05],
    [0.3, 7.17, 0.23],
    [0.28, 7.31, 0],
    [0.43, 7.12, -0.14],
    [0, 5.52, 0.62],
    [0, 4.1, 2.18],
  ]);
  const pos = V(),
    focus = V(),
    pointer = new T.Vector2(),
    target = pointer.clone();
  const climberView = V(),
    overhead = V(),
    center = V(-1, 4, 2.5),
    goal = center.clone();
  const routeCenters = [
    [-1, 4, 2.5],
    [4.17, 4, 1.83],
    [-7.25, 4, 0.65],
  ];
  const paths = routes.map((seq) =>
    curve(
      seq.map(([x, z]) => {
        const h = grid[Math.round((9 + z) * 16) * 513 + Math.round((16 + x) * 16)] / 5000 - 3;
        return [x, h * 0.23 + 3.1, z];
      }),
    ).getPoints(60),
  );
  let current = 0,
    sceneTime = 0,
    last = 0,
    frame = 0,
    active = true,
    lost = false,
    desired = 0,
    progress = 0;
  const line = root.querySelector('.itinerary'),
    trail = line.querySelectorAll('path'),
    pins = line.querySelectorAll('circle');
  const name = root.querySelector('.label-peak'),
    start = root.querySelector('.label-base');
  const w = () => canvas.clientWidth,
    h = () => canvas.clientHeight;
  let portrait = false;
  function project() {
    const width = w(),
      height = h();
    const points = paths[current].map((v) => {
      climberView.copy(v).project(camera);
      return [
        Math.round((0.5 + 0.5 * climberView.x) * width),
        Math.round((0.5 - 0.5 * climberView.y) * height),
      ];
    });
    const d = 'M' + points.map((p) => p.join(',')).join(' L');
    trail.forEach((el) => el.setAttribute('d', d));
    [points[0], points.at(-1)].forEach(([x, y], i) => {
      pins[i].setAttribute('cx', x);
      pins[i].setAttribute('cy', y);
      const el = i ? name : start;
      el.style.left = x + 'px';
      el.style.top = y + 'px';
    });
  }
  function draw(now) {
    frame = 0;
    if (!active || lost || document.hidden) return;
    const dt = Math.max(0.001, Math.min(0.33, (now - last) / 1000));
    last = now;
    sceneTime += dt;
    const ease = reduced ? 1 : 1 - Math.exp(-11 * dt);
    pointer.lerp(target, ease * 0.7);
    center.lerp(goal, reduced ? 1 : 1 - Math.exp(-6 * dt));
    progress += (desired - progress) * ease;
    const t = reduced ? Math.min(1, Math.round(progress * 4) * 0.25) : progress;
    const lift = smooth(t, 0.816, 0.996),
      atlas = smooth(t, 0.84, 0.982),
      cloud = Math.exp(-Math.pow((t - 0.434) * 9.4, 2));
    const narrow = Math.max(0, 1 - camera.aspect);
    views.getPoint(t, pos);
    aim.getPoint(t, focus);
    pos.x += pointer.x * (1.16 - narrow) * Math.max(0.08, 1 - 2.7 * t);
    pos.y += pointer.y * (0.22 - 0.1 * t);
    focus.x += 0.12 * pointer.x;
    focus.y += 0.105 * pointer.y - 0.68 * narrow * (1 - smooth(t, 0.05, 0.6));
    const approach = narrow * Math.exp(-Math.pow((t - 0.704) * 10, 2));
    focus.y -= 0.91 * approach;
    focus.x += 0.43 * approach;
    const height = portrait
      ? 4 + Math.max(30, 8 / camera.aspect)
      : 4 + Math.max(16, 12 / camera.aspect);
    overhead.copy(center).add(V(0.52 + pointer.x * 0.82, height - 4, 2.4 + pointer.y * 0.68));
    pos.lerp(overhead, lift);
    focus.lerp(center, lift);
    camera.position.copy(pos);
    camera.lookAt(focus);
    camera.projectionMatrix.elements[8] = portrait ? 0 : -0.42 * lift;
    camera.projectionMatrix.elements[9] = portrait ? -0.59 * lift : 0;
    camera.updateMatrixWorld();
    if (atlas > 0.15) project();
    uniforms.atlas.value = atlas;
    uniforms.cloud.value = cloud;
    uniforms.sun.value = smooth(t, 0.09, 0.75);
    uniforms.clock.value = reduced ? 0 : sceneTime;
    party.visible = t < 0.9;
    background.visible = t < 0.93;
    snow.visible = !reduced && t < 0.84;
    if (snow.visible) {
      snow.position.copy(pos).lerp(focus, 0.32);
      snow.material.uniforms.clock.value = sceneTime;
      snow.material.uniforms.power.value = 0.49 + 0.47 * cloud;
    }
    renderer.render(scene, camera);
    const moving =
      Math.abs(progress - desired) > 0.00025 ||
      pointer.distanceTo(target) > 0.002 ||
      center.distanceTo(goal) > 0.002;
    if (moving) request();
    else if (!reduced && !weak && t < 0.86) tick = setTimeout(request, soft ? 350 : 40);
  }
  let tick;
  function request() {
    clearTimeout(tick);
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function size() {
    portrait = w() < 850 || w() / h() < 0.95;
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        weak ? 1.12 : 1.75,
        Math.sqrt(((weak ? 1.1 : 2.4) * 1e6) / (w() * h())),
      ),
    );
    renderer.setSize(w(), h(), false);
    camera.aspect = w() / h();
    camera.fov = 36 + Math.max(0, 1 - camera.aspect) * 12;
    camera.updateProjectionMatrix();
    request();
  }
  root.addEventListener('pointermove', (ev) => {
    if (reduced) return;
    target.set((ev.clientX / innerWidth) * 2 - 1, (ev.clientY / innerHeight) * 2 - 1);
    request();
  });
  root.addEventListener('pointerleave', () => {
    target.set(0, 0);
    request();
  });
  canvas.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
    lost = true;
    root.classList.remove('rendered');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    request();
    root.classList.add('rendered');
  });
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting;
    if (active) request();
  }).observe(root);
  document.addEventListener('visibilitychange', request);
  size();
  draw(performance.now());
  root.classList.add('rendered');
  return (t, index) => {
    desired = T.MathUtils.clamp(t, 0, 1);
    current = index;
    goal.fromArray(routeCenters[index]);
    request();
  };
}
