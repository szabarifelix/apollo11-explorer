import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { circularized, columbiaAngle, eagleState, flight, fraction, mix, orbitHeight, parkingAngle, tau } from './flight'
import { earthCenter, earthSize, planets, siteAngle, stars, tilt, vehicles } from './models'
import { T } from './mission'

export type CameraMode = 'overview' | 'lunar' | 'eagle' | 'free'
export function recommended(t: number): CameraMode {
  if (t<T.loi || t>=T.return) return 'overview'
  if (t>=T.pdi && t<T.rendezvous) return 'eagle'
  return 'lunar'
}
const origin = new THREE.Vector3()
const zAxis = new THREE.Vector3(0,0,1)
const planeNormal = new THREE.Vector3(0,1,0).applyAxisAngle(zAxis,tilt)
const siteLatitude = .674*Math.PI/180
function polar(angle: number, radius: number, latitude=0) {
  return new THREE.Vector3(-Math.sin(angle)*Math.cos(latitude),Math.sin(latitude),Math.cos(angle)*Math.cos(latitude))
    .multiplyScalar(radius).applyAxisAngle(zAxis,tilt)
}
// Enlarge the vertical scale and spread the final approach across the globe.
function lunar(angle: number, height: number) {
  return polar(siteAngle+angle+.59*Math.sin(angle),1+.56*Math.sqrt(height/orbitHeight),siteLatitude*Math.cos(angle))
}
const site = lunar(0,0)
const earthOrbit = (a: number,h=191) => polar(a,earthSize+.65*h/191).add(earthCenter)
const pathToBase = (t: number) => {
  const { angle,altitude } = eagleState(t)
  return lunar(angle,altitude)
}
function orbit(t: number) {
  return lunar(columbiaAngle(t),flight(t).altitude)
}
const departure = earthOrbit(parkingAngle(T.coast))
const arrival = earthOrbit(.22,122)
const out = new THREE.CubicBezierCurve3(departure,
  departure.clone().add(new THREE.Vector3(-1,7,-4)), new THREE.Vector3(7,5,-3), orbit(T.loi))
const back = new THREE.CubicBezierCurve3(orbit(T.return),
  new THREE.Vector3(-5,-7,4), arrival.clone().add(new THREE.Vector3(7,-7,4)), arrival)

function columbia(f: ReturnType<typeof flight>) {
  if (f.transfer) return f.inbound ? back.getPointAt(1-f.x) : out.getPointAt(f.x)
  if (f.t<T.coast) return earthOrbit(parkingAngle(f.t),f.altitude)
  if (f.t>=T.entry) return earthOrbit(.22+.5*(1-(1-fraction(f.t,T.entry,T.chutes))**3),f.altitude)
  return lunar(columbiaAngle(f.t),f.lm ? orbitHeight : f.altitude)
}
function paths(scene: THREE.Scene) {
  function line(color: number, fn: (s: number) => THREE.Vector3, dashed=false) {
    const points = Array.from({length:361},(_,i) => fn(i/360))
    const material = dashed
      ? new THREE.LineDashedMaterial({color,dashSize:.043,gapSize:.026})
      : new THREE.LineBasicMaterial({color,transparent:true,opacity:.86})
    const curve = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),material)
    if(dashed) curve.computeLineDistances()
    scene.add(curve)
    return curve
  }
  const mint = 0x70ecca, gold = 0xffb538
  const parking = line(mint,u=>earthOrbit(tau*u))
  const outbound = line(mint,u=>out.getPoint(u))
  const inbound = line(gold,u=>back.getPoint(u))
  const ring = line(mint,u=>lunar(tau*u,orbitHeight))
  const oval = line(mint,u=>orbit(T.lunar+u*(circularized-T.lunar)/2))
  const descent = line(gold,u=>pathToBase(mix(T.doi,T.pdi,u)),true)
  const approach = line(gold,u=>pathToBase(mix(T.pdi,T.touchdown,u)))
  const ascent = line(gold,u=>pathToBase(mix(T.ascent,T.rendezvous,u)))
  const rendezvous = line(gold,u=>pathToBase(mix(T.rendezvous,T.docking,u)),true)
  return (t: number, wide: boolean) => {
    parking.visible = wide && t<T.loi
    outbound.visible = wide && t<T.loi
    inbound.visible = wide && t>=T.tei
    oval.visible = t>=T.loi && t<circularized
    ring.visible = !oval.visible && (!wide || t<T.return)
    descent.visible = approach.visible = t>=T.undocking && t<T.ascent
    ascent.visible = rendezvous.visible = t>=T.ascent && t<T.docking
  }
}

export function createScene(host: HTMLDivElement, initial: number, onFree: () => void, unavailable: () => void) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2',{ antialias:true, alpha:false })
  if (!context) { unavailable(); return }
  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias:true })
  renderer.setClearColor(0x03070e)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,2))
  canvas.setAttribute('aria-label','3D flight path. Drag to rotate and scroll or pinch to zoom.')
  host.prepend(canvas)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(38,1,.015,300)
  const controls = new OrbitControls(camera,canvas)
  controls.maxDistance = 70
  controls.rotateSpeed = .62
  controls.zoomSpeed = .84
  controls.enablePan = false
  let time = initial, mode = recommended(initial), width = 1, height = 1
  let frame = 0, closed = false
  function redraw() {
    if (!closed && !frame) frame = requestAnimationFrame(draw)
  }
  const sky = stars(scene)
  const bodies = planets(scene,redraw)
  const ship = vehicles(scene)
  const showPaths = paths(scene)
  const labels = Object.fromEntries(['cm','lm','base','earth','moon'].map(id =>
    [id,host.querySelector<HTMLElement>('[data-tag="'+id+'"]')!]))
  const mid = earthCenter.clone().multiplyScalar(.515)
  function frameCamera() {
    if(mode==='free') return
    const aspect = camera.aspect
    const wide = mode==='overview'
    const follow = mode==='lunar'
    const angle = columbiaAngle(Math.max(T.loi,Math.min(T.return,time)))
    const offset = wide ? new THREE.Vector3(-.92,.76,.45)
      : follow ? polar(siteAngle+angle+.59*Math.sin(angle)-.65,1).addScaledVector(planeNormal,.57)
      : polar(siteAngle-.25-Math.max(0,1.55-aspect)*.22,1).addScaledVector(planeNormal,.35)
    const distance = wide ? Math.max(21,37/aspect) : (follow ? 5.3 : 4.65)*Math.max(1,1.28/aspect)
    controls.target.copy(wide ? mid : origin)
    controls.minDistance = wide ? 3 : 1.12
    camera.position.copy(offset.normalize().multiplyScalar(distance)).add(controls.target)
    controls.update()
  }
  function free() {
    if(mode!=='free') { mode='free'; onFree() }
    controls.enablePan = true
  }
  controls.addEventListener('start',free)
  controls.addEventListener('change',redraw)
  function preset(next: CameraMode) {
    mode = next
    controls.enablePan = mode==='free'
    frameCamera()
    redraw()
  }

  // Hide labels behind the limb. Keep text upright and a constant CSS size.
  const projected = new THREE.Vector3(), ray = new THREE.Ray()
  const globe = new THREE.Sphere(origin,1), world = new THREE.Sphere(earthCenter,earthSize)
  const hit = new THREE.Vector3()
  function label(id: string, point: THREE.Vector3, visible: boolean, dy=0) {
    const tag = labels[id]
    projected.copy(point).project(camera)
    const x = width*(projected.x+1)/2, y = height*(1-projected.y)/2+dy
    const body = id==='moon'||id==='earth'
    if (visible && !body) {
      ray.origin.copy(camera.position)
      ray.direction.subVectors(point,camera.position).normalize()
      for (const sphere of [globe,world]) {
        if (ray.intersectSphere(sphere,hit) && hit.distanceTo(camera.position)+.001<point.distanceTo(camera.position)) visible=false
      }
    }
    tag.hidden = !visible || projected.z>1 || projected.z< -1 || x<0 || x>width || y<0 || y>height
    tag.style.transform = 'translate('+x+'px,'+y+'px)'
    const left = id==='lm' ? x>90 : id==='base' ? x>195 : x>width-(tag.textContent!.length*(width<500?6.6:7.8)+39)
    tag.classList.toggle('left',left)
    tag.classList.toggle('below',y<88)
  }
  function draw() {
    frame=0
    const f = flight(time)
    if(mode==='lunar') frameCamera()
    camera.updateMatrixWorld()
    sky.position.copy(camera.position)
    bodies.earth.rotation.y = time/86164*tau-1.6
    const wide = camera.position.distanceTo(origin)>9 || mode==='overview'
    showPaths(time,wide)
    const cm = ship.cm, lm = ship.lm
    cm.position.copy(columbia(f))
    const nearMoon = time>=T.loi && time<T.return
    const radial = cm.position.clone().sub(nearMoon ? origin : earthCenter).normalize()
    const tangent = radial.clone().cross(planeNormal).normalize()
    const up = new THREE.Vector3(0,1,0)
    cm.quaternion.setFromUnitVectors(up,tangent)
    ship.service.visible = time<T.prepare
    ship.legs.visible = time<T.ascent
    const scale = (point: THREE.Vector3, size: number) => Math.min(wide ? .42 : .115,point.distanceTo(camera.position)*size/height)
    cm.scale.setScalar(scale(cm.position,wide ? 10 : 15))
    if (time>=T.prepare) cm.position.addScaledVector(tangent,-.56*cm.scale.x)
    if (time>=T.entry || time<T.parking) cm.position.addScaledVector(radial,cm.scale.x*.53)
    const joined = (time>=3*3600+24*60+4 && time<T.undocking) || (time>=T.docking && time<T.jettison)
    lm.visible = joined || (time>=T.undocking && time<T.docking)
    if(joined) {
      lm.scale.copy(cm.scale)
      lm.position.copy(cm.position).addScaledVector(tangent,1.48*cm.scale.x)
      lm.quaternion.setFromUnitVectors(up,tangent.negate())
    } else if(lm.visible) {
      lm.position.copy(pathToBase(time))
      const outward = lm.position.clone().normalize()
      const size = scale(lm.position,wide?9:16)
      lm.scale.setScalar(size)
      const clearance = .9*fraction(time,T.pdi,T.touchdown)*(1-fraction(time,T.ascent,T.rendezvous))
      const separation = 1.65*(1-fraction(time,T.doi,T.pdi)+fraction(time,T.rendezvous,T.docking))
      lm.position.addScaledVector(outward,size*(clearance-separation))
      const brake = 1-fraction(time,T.pdi,T.p64)
      const direction = outward.clone().applyAxisAngle(planeNormal,brake*1.15)
      lm.quaternion.setFromUnitVectors(up,direction)
    }
    const name = joined ? 'Columbia + Eagle' : 'Columbia'
    if(labels.cm.textContent!==name) labels.cm.textContent=name
    label('cm',cm.position,true)
    label('lm',lm.position,lm.visible && !joined)
    label('base',site,!wide)
    const focal = height/(2*Math.tan(camera.fov*Math.PI/360))
    label('earth',earthCenter,true,(wide?2.45:earthSize)*focal/camera.position.distanceTo(earthCenter)+17)
    label('moon',origin,wide,1.65*focal/camera.position.length()+18)
    renderer.render(scene,camera)
  }
  function resize() {
    width=Math.max(1,host.clientWidth)
    height=Math.max(1,host.clientHeight)
    camera.aspect=width/height
    camera.updateProjectionMatrix()
    renderer.setSize(width,height,false)
    frameCamera()
    redraw()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  resize()
  canvas.addEventListener('webglcontextlost',unavailable)
  return {
    preset,
    update(t: number) { time=t; redraw() },
    zoom(factor: number) { free(); controls.dollyIn(factor) },
    dispose() {
      closed=true
      cancelAnimationFrame(frame)
      observer.disconnect()
      canvas.removeEventListener('webglcontextlost',unavailable)
      controls.dispose()
      bodies.dispose()
      scene.traverse(object => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.Line) {
          object.geometry.dispose()
          object.material.dispose()
        }
      })
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    },
  }
}
