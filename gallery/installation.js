import * as T from "./vendor/three.module.min.js";

// Cross section of the milled rim, swept over concentric rounded rectangles.
// The small reverse bevel in the front edge makes a separate band of highlights.
function bezel() {
  const profile = [
    [0, -0.071],
    [0.003, -0.078],
    [0.012, -0.082],
    [0.116, -0.082],
    [0.131, -0.078],
    [0.137, -0.069],
    [0.14, -0.048],
    [0.14, 0.043],
    [0.137, 0.057],
    [0.13, 0.068],
    [0.123, 0.074],
    [0.107, 0.078],
    [0.035, 0.078],
    [0.028, 0.076],
    [0.025, 0.072],
    [0.021, 0.073],
    [0.013, 0.071],
    [0.004, 0.058],
    [0, 0.044],
  ];
  const coords = [],
    idx = [];
  const steps = 10,
    rowSize = 4 * (steps + 1);
  for (const [d, z] of profile) {
    for (let q = 0; q < 4; q++) {
      for (let k = 0; k <= steps; k++) {
        const a = Math.PI * (q + k / steps) * 0.5;
        coords.push(
          (q === 0 || q === 3 ? 1 : -1) * 2.344 + Math.cos(a) * (0.056 + d),
          (q < 2 ? 1 : -1) * 1.444 + Math.sin(a) * (0.056 + d),
          z,
        );
      }
    }
  }
  for (let r = 0; r < profile.length; r++) {
    for (let i = 0; i < rowSize; i++) {
      const j = (i + 1) % rowSize,
        l = r * rowSize,
        m = ((r + 1) % profile.length) * rowSize;
      idx.push(l + i, l + j, m + i, m + i, l + j, m + j);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// The reflected studio has broad softboxes, a low horizon and narrow flags.
// Calculating it in view space avoids downloading an HDR environment map.
const vShader = `
varying vec3 vEye,vNormal,vPoint;
void main(){
 vec4 view=modelViewMatrix*vec4(position,1.);
 vPoint=position;
 vEye=-view.xyz;vNormal=normalMatrix*normal;
 gl_Position=projectionMatrix*view;
}`;
const fShader = `
varying vec3 vEye,vNormal,vPoint;
float light(float n,float center,float width){
 float d=(n-center)/width;
 return 1./(1.+d*d*d*d);
}
void main(){
 vec3 n=normalize(vNormal),v=normalize(vEye);
 if(dot(v,n)<0.)n=-n;
 vec3 r=reflect(-v,n);
 float a=dot(r,vec3(.88,.52,-.18));
 float b=dot(r,vec3(-.69,.75,.3));
 float angle=1.-abs(dot(n,v));
 float f=.19+.42*smoothstep(-.8,.85,r.y)+.2*r.x;
 f+=.58*light(a,.08,.105)+.47*light(a,-.42,.16)+.77*light(b,.56,.14);
 f-=.42*light(b,.29,.12)+.36*light(a,-.19,.06);
 f+=.58*light(a,-.245,.009)+.82*light(b,-.09,.025)+.85*light(a,.81,.065);
 f=f*.86+.32*pow(angle,3.0)+.07*sin(8.*r.y);
 f*=.64+.34*smoothstep(-.07,.075,vPoint.z);
 f*=.76+.24*smoothstep(-2.2,-.25,vPoint.x);
 f*=1.-.39*smoothstep(10.,12.5,length(vEye));
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
 vec3 metal=vec3(.92,.958,1.)*max(f,.095)+grain*.045;
 metal+=vec3(.12,.068,0.)*light(b,.61,.15);
 gl_FragColor=vec4(metal,1.);
}`;

export function mount(canvas, items, video, lowMotion, initial) {
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
    premultipliedAlpha: true,
  });
  if (!context) return;
  const gl = new T.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  });
  const scene = new T.Scene(),
    eye = new T.PerspectiveCamera(36, 1, 0.05, 60);
  const rack = new T.Group();
  scene.add(rack);
  const coat = new T.ShaderMaterial({
    vertexShader: vShader,
    fragmentShader: fShader,
    side: T.DoubleSide,
  });
  const geometry = bezel(),
    plane = new T.PlaneGeometry(4.819, 3.019);
  const backing = new T.BoxGeometry(4.84, 3.04, 0.102),
    black = new T.MeshBasicMaterial({ color: 0x101115 });
  const loader = new T.TextureLoader(),
    frames = [],
    count = items.length;
  const live = new T.VideoTexture(video);
  live.colorSpace = T.SRGBColorSpace;
  let current = initial,
    playing = false,
    visible = false,
    raf = 0,
    prev = 0;
  let width,
    height,
    scale,
    cx,
    cy,
    small,
    activeTween,
    sample = false;
  const target = { x: 0, y: 0 },
    cursor = { x: 0, y: 0 },
    view = { shift: 0, zoom: 0 },
    pulse = { t: 0 };
  const mod = (n) => (n + count) % count;
  const wake = () => {
    if (!raf && visible) raf = requestAnimationFrame(draw);
  };
  const setVisible = (on) => {
    visible = on;
    if (on) {
      prev = 0;
      wake();
    }
  };
  for (const item of items) {
    const group = new T.Group(),
      rim = new T.Mesh(geometry, coat);
    const tex = loader.load(item.querySelector("img").src, () => {
      wake();
    });
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy());
    const surface = new T.MeshBasicMaterial({ map: tex, toneMapped: false });
    const display = new T.Mesh(plane, surface),
      back = new T.Mesh(backing, black);
    display.position.z = 0.044;
    back.position.z = -0.014;
    group.add(rim, display, back);
    rack.add(group);
    frames.push({ group, surface, tex });
  }
  function size() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    small = matchMedia("(max-width:840px),(max-aspect-ratio:10/11)").matches;
    const mobile = width <= 630;
    cx = small ? 0.46 : 0.654;
    cy = small ? 0.505 : 0.522;
    scale = (small ? (mobile ? 6.98 : 6.35) : 4.16) / 4.8;
    if (!small) scale = Math.min(scale, (height / width) * 1.55);
    gl.setPixelRatio(
      Math.min(
        Math.max(window.devicePixelRatio || 1, small ? 1.55 : 1.04),
        2,
        Math.sqrt(2100000 / (width * height)),
      ),
    );
    gl.setSize(width, height, false);
    eye.fov = (Math.atan((0.5 * height) / width) * 360) / Math.PI;
    rack.scale.setScalar(scale);
    wake();
  }
  function draw(now) {
    raf = 0;
    if (!visible || !width || !height) return;
    if (
      playing &&
      !activeTween &&
      now - prev < 30 &&
      Math.abs(cursor.x - target.x) + Math.abs(cursor.y - target.y) < 0.005
    ) {
      wake();
      return;
    }
    const dt = Math.min(0.09, (now - prev) * 0.001 || 0.016);
    prev = now;
    const tracking = 1 - Math.exp(-dt * 5.2);
    cursor.x += (target.x - cursor.x) * tracking;
    cursor.y += (target.y - cursor.y) * tracking;
    const fly = view.zoom,
      still = lowMotion.matches ? 0 : 1 - fly;
    const bob = still * Math.sin(pulse.t * 0.87),
      lift = still * Math.sin(pulse.t * 0.51);
    const px = cursor.x * still,
      py = cursor.y * still;
    eye.position.set(0, 0, 10 - fly * 9.15);
    eye.setViewOffset(
      width,
      height,
      (0.5 - cx) * width * (1 - fly),
      (0.5 - cy) * height * (1 - fly),
      width,
      height,
    );
    rack.rotation.set(py * 0.098, px * 0.136, px * 0.029);
    rack.position.y = 0.044 * bob;
    frames.forEach(({ group, surface, tex }, i) => {
      const slot = mod(i - current);
      let s = slot + view.shift;
      if (s > count - 1 && view.shift > 0) s -= count;
      let d = Math.max(0, s),
        t = Math.sqrt(d),
        step = d * 0.27;
      const isFront = i === current;
      const escape = Math.max(-s, 0);
      group.position.set(
        0.131 * d +
          0.22 * t +
          0.11 * Math.sin(step) +
          0.14 * t * px -
          escape ** 2 * 5.75,
        0.074 * d - 0.107 * t + 0.08 * t * py + escape * 0.72,
        -d * 0.382 + escape * 1.2,
      );
      group.rotation.order = "ZXY";
      group.rotation.set(
        (0.103 - 0.023 * d + lift * 0.026) * (1 - fly) + escape * 0.36,
        (-0.39 + 0.026 * d + lift * 0.046) * (1 - fly) + escape * 0.77,
        (0.13 - 0.208 * d + 0.0093 * d * d + bob * 0.016) * (1 - fly) +
          0.39 * escape,
      );
      group.visible =
        escape < 0.81 && d < count - 0.02 && (fly < 0.7 || isFront);
      const chosen = isFront && sample && video.readyState >= 2 ? live : tex;
      if (surface.map !== chosen) {
        surface.map = chosen;
        surface.needsUpdate = true;
      }
      surface.color.setScalar(Math.max(0.12, 1 - 0.42 * t));
    });
    gl.render(scene, eye);
    if (frames[current].tex.image) canvas.parentElement.classList.add("webgl");
    if (playing && !lowMotion.matches) pulse.t += dt;
    if (
      playing ||
      activeTween ||
      Math.abs(cursor.x - target.x) + Math.abs(cursor.y - target.y) > 0.002
    )
      wake();
  }
  function select(index, delta) {
    activeTween?.kill();
    current = index;
    view.shift = lowMotion.matches ? 0 : delta;
    activeTween = gsap.to(view, {
      shift: 0,
      duration: lowMotion.matches ? 0 : 0.89,
      ease: "power3.inOut",
      onUpdate: wake,
      onComplete() {
        activeTween = null;
        wake();
      },
    });
    wake();
  }
  function reset() {
    view.zoom = 0;
    view.shift = 0;
    gsap.killTweensOf(view);
    activeTween = null;
    wake();
  }
  function fly(done) {
    activeTween?.kill();
    view.shift = 0;
    activeTween = gsap.to(view, {
      zoom: 1,
      duration: 0.97,
      ease: "power3.inOut",
      onUpdate: wake,
      onComplete: done,
    });
  }
  function setPlaying(play, freeze = false) {
    playing = play;
    sample = play || freeze;
    wake();
  }
  video.addEventListener("timeupdate", () => {
    if (playing && lowMotion.matches) wake();
  });
  new ResizeObserver(size).observe(canvas);
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    canvas.parentElement.classList.remove("webgl");
    setVisible(false);
  });
  canvas.addEventListener("webglcontextrestored", () => {
    size();
    setVisible(true);
  });
  size();
  return {
    setVisible,
    setPlaying,
    select,
    fly,
    reset,
    pointer(x, y) {
      target.x = x;
      target.y = y;
      wake();
    },
  };
}
