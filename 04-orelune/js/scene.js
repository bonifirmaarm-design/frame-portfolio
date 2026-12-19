import * as T from './vendor/three.module.min.js';
const { sin, cos, PI, pow, max, abs } = Math;
const cycle = 2 * PI;
const Vector = T.Vector3;
const p = (a, y, r) => new Vector(r * sin(a), y, r * cos(a));
const shift = (a) => -0.136 * sin(a * 2 + 0.4) + 0.032 * sin(a * 3 + 1.9);
const radius = (a) => 1.224 + 0.018 * cos(a * 3 - 0.4);
// Approximate RGB reflectance at normal incidence. The red cast in the shadows
// comes from the same burgundy silk as the set, not from the colour of the alloy.
const alloys = [
  [0.993, 0.616, 0.294],
  [0.817, 0.83, 0.836],
  [0.984, 0.536, 0.366],
];
const vertex = `
 varying vec3 vN;
 varying vec3 vPos;
 varying vec2 vAO;
 varying vec3 localPos;
 #ifdef STONE
 varying mat3 localToCamera;
 #endif
 void main(){
  localPos=position;
  #ifdef USE_INSTANCING
   vec4 pos=modelViewMatrix*instanceMatrix*vec4(position,1.);
   mat3 rotation=normalMatrix*mat3(instanceMatrix);
   vN=rotation*normal;
   #ifdef STONE
    localToCamera=rotation/length(rotation[0]);
   #endif
  #else
   vec4 pos=modelViewMatrix*vec4(position,1.);
   vN=normalMatrix*normal;
  #endif
  vAO=uv;
  vPos=pos.xyz;
  gl_Position=projectionMatrix*pos;
 }`;
const studio = `
 varying vec3 vN;
 varying vec3 vPos;
 varying vec2 vAO;
 varying vec3 localPos;
 uniform float slit;
 uniform float macro;
 uniform float drift;
 uniform sampler2D silk;
 float square(float x){return x*x;}
 float panel(float x,float width,float blur){
  return 1.-smoothstep(width-blur,width+blur,abs(x));
 }
 vec3 environment(vec3 r){
  float x=.92*r.x-.392*r.y+drift*.045;
  float y=.392*r.x+.92*r.y;
  float z=r.z;
  // Broad overhead window and black studio flags.
  float roof=smoothstep(.03,.93,y)*smoothstep(-.99,.62,z);
  float diffuser=panel(x+.22*y+.54,.31,.14)*smoothstep(-.7,.76,y)*smoothstep(-.8,.14,z);
  float soft=panel(y-.17*x-.59,.29,.04)*smoothstep(-.86,.3,z);
  float shadow=panel(z-.5*x+.02,.16,.055)*smoothstep(-.1,.9,y);
  float strip=panel(x+.34*z+.59,.056,.031)*smoothstep(-.55,.65,y);
  float key=panel(x+.04*z-.87,.052,.025);
  float rim=panel(z+.66,.078,.032)*smoothstep(-.55,.84,y);
  float back=panel(y+.17*x+.81,.04,.067);
  float dark=panel(x+.13*z-.07,.42,.13)*smoothstep(.0,.44,z);
  float horizon=.32*panel(y+.1*x+.06,.115,.056);
  float lum=(.008+.14*max(y,0.)+1.9*roof+1.24*soft+1.17*diffuser+horizon)*(1.-.94*shadow)*(1.-.85*dark);
  vec3 window=vec3(1.,.952,.889)*(lum+3.1*strip+4.4*key+3.85*rim+.58*back);
  vec3 ground=texture2D(silk,r.xz*.475+.5).rgb;
  vec3 bounce=vec3(.082,.057,.044)*(1.-smoothstep(-.81,.8,y+.3*x))*smoothstep(-1.,.2,z);
  return window+bounce+(.09+.79*smoothstep(-.07,.75,-y))*ground;
 }
 float beam(){
   float dist=(vPos.x+.24*vPos.y)-slit*(-vPos.z)*.31;
   return exp(-square(dist*5.7))*macro;
 }
 vec3 printGrade(vec3 x){
   x=max(x,vec3(0.));
   return pow(clamp(1.12*x/(x+.67),0.,1.),vec3(.558));
 }`;
const fragment =
  studio +
  `
 uniform vec3 alloy;
 uniform sampler2D grain;
 void main(){
  vec3 n=normalize(vN);
  vec3 view=normalize(-vPos);
  // Hairline polish locked to the circumferential direction of the ring.
  vec2 polar=vec2(atan(localPos.x,localPos.z)*.31831,localPos.y);
  vec3 brushing=texture2D(grain,polar*vec2(1.,2.)).xyz-.5;
  float micro=brushing.x*.083+brushing.y*.04;
  n=normalize(n+vec3(brushing.z*.016,micro*.18,0.));
  vec3 r=reflect(-view,n);
  float fres=pow(max(0.,1.-max(0.,dot(n,view))),5.);
  float occlusion=(1.-vAO.x)*(1.-vAO.y);
  float rollOff=.7+.34*n.y-.08*n.x;
  vec3 f=mix(alloy,vec3(1.),fres);
  vec3 flags=environment(r);
  float spot=panel(r.x-.31*r.y-.21,.052,.034)*smoothstep(-.9,.45,r.z);
  float glint=beam()*(.87+.72*r.z+spot*8.);
  vec3 light=flags*(1.-macro*.37)+max(0.,glint)*vec3(1.,.94,.83);
  vec3 lum=(light*f+.007*alloy)*pow(occlusion,1.42)*rollOff;
  lum*=1.+micro*.66;
  lum*=mix(vec3(1.),alloy,(.77-.35*fres)*(1.-smoothstep(.1,2.1,dot(lum,vec3(.33)))));
  gl_FragColor=vec4(printGrade(lum),1.);
 }`;

// In the normalized stone coordinate system, intersect a ray with a cut pavilion.
// Internal reflection at the lower facets returns a different part of the window
// to the eye in each crown facet. The table and crown are real mesh geometry.
const brilliant =
  studio +
  `
 varying mat3 localToCamera;
 float pavilion(vec3 p,vec3 d,out vec3 N){
  float nearT=30.;
  for(int i=0;i<8;i++){
   float theta=(float(i)+.5)*.785398;
   vec3 norm=normalize(vec3(cos(theta),sin(theta),-1.11));
   float t=(.630-dot(p,norm))/max(1.e-5,dot(d,norm));
   if(dot(d,norm)>.001&&t>0.001&&t<nearT){nearT=t;N=norm;}
  }
  return nearT;
 }
 void main(){
  vec3 n=normalize(vN);
  vec3 v=normalize(vPos);
  if(dot(n,v)>0.)n=-n;
  vec3 exitDir=reflect(v,n);
  vec3 reflection=environment(exitDir);
  vec3 direction=transpose(localToCamera)*refract(v,n,1./2.417);
  vec3 pt=localPos;
  float brilliance=1.;
  for(int k=0;k<3;k++){
   vec3 N=vec3(0.,0.,1.);
   float t=pavilion(pt,direction,N);
   if(t>4.||pt.z+t*direction.z>.41)break;
   pt+=direction*t-N*.0003;
   if(dot(N,direction)>.912)brilliance*=.15;
   direction=reflect(direction,N);
  }
  vec3 path=localToCamera*direction;
  vec3 returned=environment(path);
  vec3 fire=mix(vec3(.74,.87,1.),vec3(1.,.91,.73),smoothstep(-.75,.6,path.x));
  float f=.072+.92*pow(1.-abs(dot(v,n)),5.);
  float aperture=dot(path,vec3(.57,.48,.53));
  float flash=smoothstep(.22,.72,sin(path.x*24.+path.y*16.+path.z*7.));
  float spark=beam()*(.024+flash)*smoothstep(-.1,.58,aperture);
  returned+=vec3(.60,.78,1.)*flash*.25;
  returned+=vec3(1.,.92,.88)*panel(path.y+.26*path.z-.14,.052,.025);
  
  vec3 lum=mix((returned+.007)*fire*brilliance,reflection,f)+vec3(1.,.963,.926)*spark*1.72;
  gl_FragColor=vec4(printGrade(lum*1.17),1.);
 }`;

function grainMap() {
  const side = 512,
    pixels = new Uint8Array(side * side * 4);
  let seed = 217;
  const sample = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let j = 0; j < side; j++) {
    let streak = sample();
    for (let i = 0; i < side; i++) {
      if (sample() < 0.083) streak = sample();
      pixels.set([streak * 255, sample() * 255, sample() * 255, 255], (j * side + i) * 4);
    }
  }
  const map = new T.DataTexture(pixels, side, side);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipMapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}
// Two fluted shoulders with variable section and a central seat follow a wave.
// UV channels hold static occlusion and attenuation between the neighbouring bands.
function band(side, low) {
  const segments = (low ? 12 : 22) * 38,
    steps = low ? 28 : 52;
  const g = new T.BufferGeometry(),
    points = [],
    index = [],
    ao = [];
  for (let i = 0; i < segments; i++) {
    const a = (cycle * i) / segments;
    const bulb = 0.5 + 0.5 * cos(a * 2 + side * 1.46);
    const width = side ? 0.164 + 0.078 * bulb : 0.105;
    const depth = side ? 0.175 + 0.065 * bulb : 0.102;
    for (let j = 0; j < steps; j++) {
      const b = (cycle * j) / steps;
      const outward = max(0, cos(b));
      const groove = side ? pow(0.526 + 0.474 * cos(38 * a + 1.74 * sin(b) + 0.82 * cos(a)), 0.52) : 1;
      const domed = depth + 0.069 * (groove - 0.76) * pow(outward, 0.85);
      const r = side ? 0.984 + domed * (1 + cos(b) * 0.98) : radius(a) - 0.085 + 0.113 * cos(b);
      const y = shift(a) + side * (width + 0.089) + width * sin(b);
      const edge = pow(max(0, -side * sin(b)), 4);
      points.push(...p(a, y, r).toArray());
      ao.push(
        side ? 0.65 * edge : 0.33 * abs(sin(b)),
        0.49 * max(0, -cos(b)) + 0.57 * (1 - groove) * outward,
      );
      const a0 = i * steps + j,
        a1 = i * steps + ((j + 1) % steps);
      const b0 = ((i + 1) % segments) * steps + j,
        b1 = ((i + 1) % segments) * steps + ((j + 1) % steps);
      index.push(a0, b0, a1, b0, b1, a1);
    }
  }
  g.setIndex(index);
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(ao, 2));
  g.computeVertexNormals();
  return g;
}

// Round brilliant with a table, star facets, girdle and pointed pavilion.
function diamond() {
  const pos = [],
    uv = [];
  function triangle(a, b, c, k = 0) {
    pos.push(...a.toArray(), ...b.toArray(), ...c.toArray());
    uv.push(k, 0, k, 0.32, k, -0.21);
  }
  const offset = (i, r, z) => new Vector(sin((i * PI) / 8) * r, cos((i * PI) / 8) * r, z);
  const table = (i) => offset(i, 0.47, 0.45),
    star = (i) => offset(i, 0.78, 0.26),
    edge = (i) => offset(i, 1, 0);
  for (let i = 0; i < 16; i++) {
    const tip = offset(i, 0, -0.8);
    triangle(edge(i), edge(i + 1), tip, i);
    if (i % 2 !== 0) continue;
    triangle(offset(i, 0, 0.45), table(i + 2), table(i), i);
    triangle(table(i), table(i + 2), star(i + 1), i + 1);
    triangle(table(i), star(i + 1), edge(i), i + 2);
    triangle(table(i + 2), edge(i + 2), star(i + 1), i + 3);
    triangle(edge(i), star(i + 1), edge(i + 1), i + 4);
    triangle(star(i + 1), edge(i + 2), edge(i + 1), i + 5);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
export function createScene(canvas, zone, reduce) {
  const low =
    navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4 || navigator.connection?.saveData;
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!context) return;
  const gpu = context.getExtension('WEBGL_debug_renderer_info');
  const software = gpu && /swiftshader|llvmpipe/i.test(context.getParameter(gpu.UNMASKED_RENDERER_WEBGL));
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const camera = new T.PerspectiveCamera(26, 1, 0.1, 18);
  camera.position.z = 7.6;
  const scene = new T.Scene(),
    jewel = new T.Group();
  scene.add(jewel);
  const alloy = new T.Vector3(...alloys[0]),
    target = alloy.clone();

  const ground = new T.TextureLoader().load('assets/textures/silk.webp', () => {
    dirty = true;
  });
  ground.colorSpace = T.SRGBColorSpace;
  const units = {
    slit: { value: 0 },
    macro: { value: 0 },
    drift: { value: 0 },
    alloy: { value: alloy },
    silk: { value: ground },
    grain: { value: grainMap() },
  };
  const material = new T.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: units,
  });
  const bands = [-1, 0, 1].map((side) => new T.Mesh(band(side, low), material));
  const count = 48,
    place = new T.Object3D();
  const stones = new T.InstancedMesh(
    diamond(),
    new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: brilliant,
      side: T.DoubleSide,
      uniforms: units,
      defines: { STONE: 1 },
    }),
    count,
  );
  const prongGeo = new T.SphereGeometry(1, low ? 7 : 10, low ? 5 : 7);
  prongGeo.setAttribute(
    'uv',
    new T.BufferAttribute(new Float32Array(prongGeo.attributes.position.count * 2), 2),
  );
  const beads = new T.InstancedMesh(prongGeo, material, count * 2);
  beads.frustumCulled = stones.frustumCulled = false;
  jewel.add(...bands, stones, beads);
  function setStones() {
    for (let i = 0; i < count; i++) {
      const a = (cycle * i) / count;
      const spin = a;
      place.position.copy(p(spin, shift(spin), radius(spin) + 0.043));
      place.rotation.set(0, spin, a);
      place.scale.setScalar(0.077);
      place.updateMatrix();
      stones.setMatrixAt(i, place.matrix);
      for (let k = 0; k < 2; k++) {
        const b = a + (cycle * 0.5) / count;
        place.position.copy(p(b, shift(b) + (k - 0.5) * 0.117, radius(b) + 0.04));
        place.scale.setScalar(0.026);
        place.updateMatrix();
        beads.setMatrixAt(i * 2 + k, place.matrix);
      }
    }
    stones.instanceMatrix.needsUpdate = beads.instanceMatrix.needsUpdate = true;
  }
  setStones();
  let width,
    height,
    dirty = true,
    visible = true,
    last = 0;
  let tx = 0,
    ty = 0,
    drag = 0,
    tilt = 0,
    dx = 0,
    dy = 0,
    dragging = false,
    origin = 0,
    originY = 0,
    dragStart = 0;

  const motion = { progress: 0 };
  let playing = true;
  const layoutMode = matchMedia('(max-width:840px) and (min-height:700px),(max-width:840px) and (orientation:portrait),(max-aspect-ratio:9/10)');
  const layout = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const dpr = Math.min(
      devicePixelRatio,
      low ? 1 : 1.75,
      Math.sqrt((low ? 850000 : 2300000) / (width * height)),
    );
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    dirty = true;
  };
  new ResizeObserver(layout).observe(canvas);
  layout();
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    dirty = true;
  });
  observer.observe(zone);
  const release = () => {
    dragging = false;
    zone.classList.remove('dragging');
  };
  zone.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    dragging = true;
    origin = e.clientX;
    originY = e.clientY;
    dragStart = drag;
    zone.classList.add('dragging');
    zone.setPointerCapture(e.pointerId);
  });
  zone.addEventListener('pointerup', release);
  // Keep the tap following a horizontal spin available for the finish controls.
  zone.addEventListener('touchmove', (e) => {
    if (!dragging || !e.cancelable || e.touches.length !== 1) return;
    const finger = e.touches[0];
    if (Math.abs(finger.clientX - origin) > Math.abs(finger.clientY - originY) * 1.5)
      e.preventDefault();
  }, { passive: false });
  zone.addEventListener('lostpointercapture', release);
  zone.addEventListener('pointermove', (e) => {
    if (dragging) {
      drag = dragStart + ((e.clientX - origin) * 8) / width;
      dirty = true;
    }
  });
  window.addEventListener('pointermove', (e) => {
    if (reduce || e.pointerType !== 'mouse' || !playing) return;
    tx = e.clientX / innerWidth - 0.5;
    ty = e.clientY / innerHeight - 0.5;
  });
  zone.addEventListener('keydown', (e) => {
    if (['ArrowRight', 'ArrowLeft', 'Home'].includes(e.key)) {
      e.preventDefault();
      drag = e.key === 'Home' ? 0 : drag + (e.key === 'ArrowRight' ? 0.2 : -0.2) * PI;
      dirty = true;
    }
  });
  function draw(now) {
    requestAnimationFrame(draw);
    if (!visible || document.hidden || (!dirty && (!playing || reduce))) return;
    if (motion.progress > 0.9) return;
    if (!dirty && now - last < (software ? 125 : low ? 32 : 0)) return;
    const delta = Math.min(0.09, (now - last) / 1000);
    last = now;
    dirty = false;
    const s = reduce ? 1 : 1 - Math.exp(-delta * 8);
    if (playing && !reduce) {
      tilt += delta;
      dx += (tx - dx) * s;
      dy += (ty - dy) * s;
    }
    const t = tilt * 0.46,
      progress = motion.progress;
    // The full composition lives in a single camera. Shift the optical centre for
    // the cover instead of skewing the product by rotating it off-axis.
    const narrow = layoutMode.matches;
    const smooth = T.MathUtils.smoothstep;
    const approach = smooth(progress, 0.015, 0.48);
    const sweep = smooth(progress, 0.28, 0.84);
    const match = smooth(progress, 0.7, 0.97);
    const cover = 1 - approach;
    const breathe = sin(t) * 0.048;
    const initialSize = narrow
      ? Math.min(0.57, camera.aspect * 0.975)
      : Math.min(1.01, camera.aspect * 0.575);
    const size = T.MathUtils.lerp(initialSize, 1, approach);
    jewel.scale.setScalar(size);
    const pitch = (0.595 + dy * 0.21 + breathe) * cover + 0.025 * approach;
    const yaw =
      (-0.24 + drag + dx * 0.38 + 0.124 * sin(t * 0.71)) * cover + (-0.74 + sweep * 1.79) * approach;
    const roll = (0.53 + 0.03 * sin(t * 0.54)) * cover + (0.405 - 0.38 * match) * approach;
    jewel.rotation.set(pitch, yaw, roll, 'ZXY');
    const macroZ = narrow ? 4.21 : 3.11;
    camera.position.z = T.MathUtils.lerp(7.6, macroZ, approach) + match * 1.64;
    let centreY = shift(-yaw) * approach;
    camera.position.y = centreY * cos(roll);
    camera.position.x = -centreY * sin(roll);
    camera.setViewOffset(
      width,
      height,
      -width * (narrow ? 0.034 : 0.156) * cover,
      height * (narrow ? -0.013 : -0.009) * cover,
      width,
      height,
    );
    units.slit.value = (smooth(progress, 0.36, 0.78) - 0.5) * 3.47;
    units.macro.value = smooth(progress, 0.26, 0.45) * (1 - smooth(progress, 0.73, 0.96));
    units.drift.value = 0.32 * sin(t * 0.47) + dx * 0.36;

    alloy.lerp(target, s);
    if (alloy.distanceToSquared(target) > 0.00001) dirty = true;
    renderer.render(scene, camera);
  }
  draw(performance.now());
  return {
    motion,
    invalidate() {
      dirty = true;
    },
    setMetal(index) {
      target.set(...alloys[index]);
      dirty = true;
    },
    play(state) {
      playing = state;
      dirty = true;
    },
    reset() {
      drag = 0;
      dirty = true;
    },
  };
}
