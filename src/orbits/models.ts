import * as THREE from 'three'
import rock from './regolith.png'
import oceans from './blue-marble.png'

export const earthCenter = new THREE.Vector3(-7.8,-2.16,-16)
export const earthSize = 1.65
export const tilt = .19
// Project the Earth direction onto the Moon's equatorial plane. Longitude
// increases eastward, opposite the direction of the illustrated lunar orbit.
const earthLocal = earthCenter.clone().applyAxisAngle(new THREE.Vector3(0,0,1),-tilt)
const primeMeridian = Math.atan2(-earthLocal.x, earthLocal.z)
export const siteAngle = primeMeridian - 23.47*Math.PI/180
export const sun = new THREE.Vector3(-.92,.68,.52).normalize()
const vertexShader = `
  varying vec2 coord;
  varying vec3 normalW, eyeW, tangent;
  void main() {
    coord = uv;
    normalW = normalize(mat3(modelMatrix)*normal);
    tangent = normalize(mat3(modelMatrix)*vec3(normal.z,0.,-normal.x));
    vec4 world = modelMatrix * vec4(position,1.);
    eyeW = cameraPosition - world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`
const common = `
  uniform sampler2D surface;
  uniform vec3 light;
  varying vec2 coord;
  varying vec3 normalW, eyeW, tangent;
`
export function planets(scene: THREE.Scene, redraw: () => void) {
  function planet(radius: number, url: string, fragment: string) {
    const surface = new THREE.TextureLoader().load(url, redraw)
    surface.wrapS = THREE.RepeatWrapping
    surface.anisotropy = 4
    const ball = new THREE.Mesh(new THREE.SphereGeometry(radius,128,80),
      new THREE.ShaderMaterial({ vertexShader, fragmentShader: common+fragment,
        uniforms: { surface: { value: surface }, light: { value: sun } } }))
    scene.add(ball)
    return { ball, surface }
  }
  // Albedo and slope maps are linear data. The custom shaders below output
  // display RGB, including a little blue reflected light on the night side.
  const moon = planet(1,rock,`
    void main() {
      vec3 n = normalize(normalW);
      vec3 map = texture2D(surface,coord).rgb;
      vec2 grad = (map.rg-.502)*2.12;
      vec3 t = normalize(tangent);
      vec3 relief = normalize(n+t*grad.x+cross(n,t)*grad.y);
      float incidence = dot(n,light);
      float day = smoothstep(-.13,.14,incidence);
      float direct = max(0.,dot(relief,light));
      float shade = day*(.14+1.01*pow(direct,.67));
      vec3 color = vec3(.034,.046,.071)+map.b*(vec3(.079,.095,.13)+shade*vec3(1.,.992,.954));
      gl_FragColor = vec4(color,1.);
    }
  `)
  moon.ball.rotation.order = 'ZXY'
  moon.ball.rotation.z = tilt
  moon.ball.rotation.y = -Math.PI/2-primeMeridian
  const earth = planet(earthSize,oceans,`
    void main() {
      vec3 n = normalize(normalW);
      float incidence = dot(light,n);
      float day = smoothstep(-.22,.36,incidence);
      float rim = pow(1.-max(0.,dot(normalize(eyeW),n)),2.);
      vec3 map = texture2D(surface,coord).rgb;
      vec3 color = map*(.06+day*(.58+.58*max(0.,incidence)));
      color += vec3(.012,.036,.093) + vec3(.28,.64,1.)*rim*(.32+day);
      gl_FragColor = vec4(color,1.);
    }
  `)
  earth.ball.position.copy(earthCenter)
  const air = new THREE.Mesh(new THREE.SphereGeometry(earthSize*1.14,96,64),
    new THREE.ShaderMaterial({ vertexShader, side: THREE.BackSide, transparent: true,
      depthWrite: false, blending: THREE.AdditiveBlending, fragmentShader: common+`
        void main() {
          float falloff = abs(dot(normalize(eyeW),normalize(normalW)));
          gl_FragColor = vec4(.19,.52,1.,.68*pow(falloff/.48,5.));
        }
      ` }))
  air.position.copy(earthCenter)
  scene.add(air)
  return { earth: earth.ball, dispose() { moon.surface.dispose(); earth.surface.dispose() } }
}

export function stars(scene: THREE.Scene) {
  let seed = 118
  const rand = () => (seed = seed*16807%2147483647)/2147483647
  const sky = new THREE.Group()
  for (const [count,size] of [[11500,1],[1900,1.55],[220,2.4]]) {
    const points = [], colors = []
    for (let i=0;i<count;i++) {
      const angle = rand()*2*Math.PI, y = rand()*2-1, r = Math.sqrt(1-y*y)
      points.push(180*r*Math.cos(angle),180*y,180*r*Math.sin(angle))
      const b = .07+.72*rand()**3
      colors.push(b*.84,b*.92,b)
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3))
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
    sky.add(new THREE.Points(geometry,new THREE.PointsMaterial({ size, vertexColors:true, sizeAttenuation:false })))
  }
  scene.add(sky)
  return sky
}

// Small, deliberately enlarged models. Local +Y is the docking axis.
export function vehicles(scene: THREE.Scene) {
  const cm = new THREE.Group(), lm = new THREE.Group(), service = new THREE.Group(), legs = new THREE.Group()
  scene.add(cm,lm)
  cm.add(service)
  lm.add(legs)
  const white = 0xf6f7fa, metal = 0x9caabe, black = 0x263244, gold = 0xf6ad38
  function cylinder(parent: THREE.Group, color: number, top: number, base: number, h: number, y: number, sides=24) {
    const part = new THREE.Mesh(new THREE.CylinderGeometry(top,base,h,sides),
      new THREE.MeshPhongMaterial({ color, flatShading:true, shininess:18 }))
    part.position.y=y
    parent.add(part)
    return part
  }
  function box(parent: THREE.Group, color:number, w:number,h:number,d:number,x:number,y:number,z:number) {
    const part = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshPhongMaterial({color}))
    part.position.set(x,y,z)
    parent.add(part)
    return part
  }
  cylinder(cm,white,.095,.34,.44,.58)
  cylinder(cm,metal,.1,.1,.12,.84)
  cylinder(cm,black,.34,.34,.06,.33)
  cylinder(service,metal,.335,.335,.85,-.12)
  cylinder(service,white,.342,.342,.14,.18)
  cylinder(service,black,.32,.32,.1,-.55)
  cylinder(service,metal,.1,.23,.35,-.75)
  cylinder(service,black,.235,.235,.04,-.94)
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/4
    const panel = box(service,i%2 ? white : black,.13,.47,.03,.335*Math.sin(a),-.21,.335*Math.cos(a))
    panel.rotation.y=a
  }
  cylinder(legs,gold,.46,.48,.41,-.26,8)
  cylinder(legs,black,.49,.49,.06,-.07,8)
  cylinder(legs,metal,.1,.18,.21,-.57)
  cylinder(lm,white,.32,.44,.46,.22,6)
  box(lm,metal,.57,.45,.48,0,.25,.16)
  box(lm,black,.45,.16,.05,0,.33,.41)
  cylinder(lm,white,.13,.13,.16,.52)
  for(const side of [-1,1]) {
    box(lm,gold,.16,.26,.4,side*.4,.15,0)
    box(lm,white,.034,.4,.034,side*.33,.52,0)
    cylinder(lm,metal,.12,.05,.08,.72).position.x=side*.33
  }
  for(let i=0;i<4;i++) {
    const strut = new THREE.Group()
    strut.rotation.y=(i+.5)*Math.PI/2
    legs.add(strut)
    box(strut,white,.052,.85,.052,.59,-.48,0).rotation.z=.51
    box(strut,gold,.046,.55,.046,.53,-.57,0).rotation.z=1.04
    cylinder(strut,gold,.1,.13,.065,-.87,8).position.x=.8
  }
  const key = new THREE.DirectionalLight(0xfff6e8,2.7)
  key.position.copy(sun)
  scene.add(key,new THREE.HemisphereLight(0xffffff,0x8798ba,1.9))
  return { cm,lm,service,legs }
}
