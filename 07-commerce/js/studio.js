import * as T from './vendor/three.module.min.js'

// Layered value noise gives the acetate a repeatable tortoiseshell grain.
function shell(){
  const n=256, pixels=new Uint8Array(n*n*4)
  const mix=(a,b,t)=>a+(b-a)*t
  const hash=(x,y)=>{const a=Math.sin(x*92.81+y*71.33)*78221.71;return a-Math.floor(a)}
  function noise(x,y){
    const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
    return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)
  }
  const ramp=[[17,6,2],[36,9,3],[81,25,5],[150,57,3],[215,102,12],[255,168,39],[255,210,120]]
  for(let i=0;i<n*n;i++){
    const u=i%n/23,v=Math.floor(i/n)/27
    const a=u+noise(u*1.6,v*2.7)*.8,b=v+Math.sin(u*1.3)*.84
    const t=T.MathUtils.clamp((noise(a,b)*.63+noise(a*2.8,b*2.8)*.25+noise(a*7,b*8)*.12-.29)*13,0,5.99)
    const s=Math.floor(t)
    for(let k=0;k<3;k++)pixels[4*i+k]=mix(ramp[s][k],ramp[s+1][k],t-s)
    pixels[4*i+3]=255
  }
  const map=new T.DataTexture(pixels,n,n)
  map.wrapS=map.wrapT=T.MirroredRepeatWrapping
  map.repeat.set(.26,.26)
  map.magFilter=map.minFilter=T.LinearFilter
  map.colorSpace=T.SRGBColorSpace
  map.needsUpdate=true
  return map
}
function texture(w,h,draw){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  draw(c.getContext('2d'))
  const t=new T.CanvasTexture(c)
  t.colorSpace=T.SRGBColorSpace
  return t
}
function environment(){
  const map=texture(512,256,ctx=>{
    const g=ctx.createLinearGradient(0,0,0,256)
    for (const [pos,c] of [[0,'#e8e7df'],[.46,'#9998a3'],[.52,'#261e15'],[1,'#b7b09d']])g.addColorStop(pos,c)
    ctx.fillStyle=g;ctx.fillRect(0,0,512,256)
    ctx.fillStyle='#fffcfb'
    for(const box of [[16,58,136,18],[228,85,120,14],[386,18,96,60],[20,88,18,65],[79,118,86,33],[341,83,9,79]])ctx.fillRect(...box)
  })
  map.mapping=T.EquirectangularReflectionMapping
  return map
}
function geometry(profile,depth,r=.045){
  return new T.ExtrudeGeometry(profile,{depth,bevelSize:r,bevelThickness:r,bevelSegments:4,curveSegments:12})
}
function frameOutline(){
  // Half profile from bridge to temple and back, mirrored around the bridge.
  const contour=[
    [.24,.46,.39,.69,.65,.79],[1.04,.94,2.38,1.08,2.73,1.05],
    [3.04,1.03,3.01,.75,2.96,.29],[2.91,-.11,2.65,-.79,2.48,-.93],
    [2.28,-1.1,1.03,-1.13,.77,-.94],[.43,-.72,.35,-.1,.19,.04],
    [.14,.08,.08,.09,0,.09]
  ]
  const path=new T.Shape()
  path.moveTo(0,.46)
  contour.forEach(p=>path.bezierCurveTo(...p))
  for(let i=contour.length-1;i>=0;i--){
    const [x,y,a,b]=contour[i], [u,v]=i?contour[i-1].slice(4):[0,.46]
    path.bezierCurveTo(-a,b,-x,y,-u,v)
  }
  return path
}
function opening(s){
  const path=new T.Shape()
  path.moveTo(.54*s,.30)
  const curves=[
    [.35,-.04,.72,-.74,.94,-.83],[1.2,-.94,2.1,-.94,2.29,-.77],
    [2.47,-.6,2.72,.17,2.48,.46],[2.31,.67,1.82,.67,1.27,.61],
    [.83,.56,.63,.47,.54,.30]
  ]
  curves.forEach(([x,y,u,v,a,b])=>path.bezierCurveTo(s*x,y,s*u,v,s*a,b))
  return path
}
function temple(){
  const p=new T.Shape()
  p.moveTo(0,.66)
  p.bezierCurveTo(1,.65,3,.59,4.2,.51)
  p.bezierCurveTo(4.94,.45,5.3,-.13,5.68,-.77)
  p.bezierCurveTo(5.85,-1.06,5.62,-1.2,5.47,-1.04)
  p.bezierCurveTo(5.22,-.72,4.97,-.07,4.35,.14)
  p.bezierCurveTo(3.82,.33,1.29,.17,0,.15)
  p.closePath()
  return p
}
export function studio(host,tone){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.75))
  const el=renderer.domElement, controls=host.querySelector('.controls')
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(26,1,.1,80)
  scene.environment=environment()
  const main=new T.DirectionalLight(0xffefd7,2.3)
  main.position.set(-5,9,5)
  const rear=new T.DirectionalLight(0xfff6ef,2.1)
  rear.position.set(1,5,-4)
  scene.add(main,rear,new T.HemisphereLight(0xfff7f0,0xffddb5,.68))
  const frame=new T.Group()
  scene.add(frame)
  const amber=new T.MeshPhysicalMaterial({side:T.DoubleSide,map:shell(),roughness:.21,clearcoat:1,clearcoatRoughness:.09,metalness:.1})
  const ink=new T.MeshPhysicalMaterial({side:T.DoubleSide,color:0x090909,roughness:.19,clearcoat:1,clearcoatRoughness:.09})
  const olive=new T.MeshPhysicalMaterial({side:T.DoubleSide,color:0x28270f,roughness:.16,metalness:.3,opacity:.91,transparent:true,clearcoat:.6})
  const brass=new T.MeshStandardMaterial({color:0xffcb76,metalness:.9,roughness:.19})
  const line=new T.MeshBasicMaterial({wireframe:true,color:0xbbf4ff,transparent:true,opacity:.24,depthWrite:false})
  const outline=new T.LineBasicMaterial({color:0xd9fbff,transparent:true,opacity:.67})
  const meshes=[]
  function part(geo,material,x,y,z){
    const mesh=new T.Mesh(geo,material)
    mesh.original=material
    mesh.position.set(x,y,z)
    const edges=new T.LineSegments(new T.EdgesGeometry(geo,28),outline)
    edges.visible=false
    mesh.add(edges)
    meshes.push(mesh)
    frame.add(mesh)
    return mesh
  }
  const front=frameOutline()
  for (const s of [-1,1]){
    const cut=opening(s)
    front.holes.push(cut)
    part(geometry(cut,.056,.028),olive,0,0,2.57)
    const arm=part(geometry(temple(),.105),amber,2.735*s-.052,0,2.48)
    arm.rotation.y=Math.PI/2
    for(const y of [.35,.51])part(new T.BoxGeometry(.20,.075,.29),brass,s*2.743,y,2.18)
    part(new T.CylinderGeometry(.075,.075,.42,14),brass,s*2.685,.405,2.41)
    const pin=part(new T.SphereGeometry(.052,12,8),brass,s*2.778,.54,2.725)
    pin.scale.set(1.7,.7,.56)
  }
  part(geometry(front,.2),amber,0,0,2.48)
  const shadowTex=texture(256,256,ctx=>{
    const g=ctx.createRadialGradient(128,128,0,128,128,128)
    g.addColorStop(0,'rgba(40,23,12,.34)')
    g.addColorStop(1,'rgba(40,23,12,0)')
    ctx.fillStyle=g;ctx.fillRect(0,0,256,256)
  })
  const shadow=new T.Mesh(new T.PlaneGeometry(8,3),new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}))
  shadow.position.set(0,-1.95,-1.2)
  scene.add(shadow)
  let wire=false, yaw=-.61, tilt=.36, pointer=null, pending=false
  const render=()=>{
    pending=false
    frame.rotation.set(tilt,yaw,0,'XYZ')
    renderer.render(scene,camera)
  }
  function draw(){
    if(!pending)requestAnimationFrame(render)
    pending=true
  }
  function restyle(){
    for(const mesh of meshes) {
      mesh.material=wire?line:mesh.original===amber&&tone==='ink'?ink:mesh.original
      mesh.children[0].visible=wire
    }
    shadow.visible=!wire
    host.classList.toggle('mesh',wire)
    draw()
  }
  function resize(){
    const w=host.clientWidth,h=host.clientHeight
    camera.aspect=w/h
    camera.position.z=Math.max(21/camera.aspect,14.7)
    camera.updateProjectionMatrix()
    renderer.setSize(w,h,false)
    draw()
  }
  function rotate(x,y){
    yaw+=x
    tilt=T.MathUtils.clamp(tilt+y,-1.27,1.27)
    draw()
  }
  function reset(){
    yaw=-.61;tilt=.36; draw()
  }
  el.setAttribute('aria-label','3D Lido sunglasses. Rotate with arrow keys. Press Home to reset.')
  el.tabIndex=0
  host.prepend(el)
  host.classList.add('ready')
  controls.hidden=false
  el.addEventListener('keydown',e=>{
    if (e.key==='Home') reset()
    else if(e.key==='ArrowRight') rotate(.21,0)
    else if(e.key==='ArrowLeft') rotate(-.21,0)
    else if(e.key==='ArrowUp') rotate(0,.13)
    else if(e.key==='ArrowDown') rotate(0,-.13)
    else return
    e.preventDefault()
  })
  el.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return
    el.setPointerCapture(e.pointerId)
    pointer=e
  })
  el.addEventListener('pointermove',e=>{
    if(!pointer||e.pointerId!==pointer.pointerId)return
    rotate((e.clientX-pointer.clientX)*.009,(e.clientY-pointer.clientY)*.008)
    pointer=e
  })
  el.addEventListener('lostpointercapture',()=>pointer=null)
  el.addEventListener('webglcontextlost',()=>{
    host.classList.remove('ready','mesh')
    controls.hidden=true
    el.hidden=true
  })
  host.querySelector('[data-wire]').onclick=e=>{
    wire=!wire
    e.currentTarget.setAttribute('aria-pressed',String(wire))
    restyle()
  }
  host.querySelector('#reset').onclick=reset
  new ResizeObserver(resize).observe(host)
  restyle()
  resize()
  return {colour(next){
    tone=next
    wire=false
    host.querySelector('[data-wire]').setAttribute('aria-pressed','false')
    restyle()
  }}
}
