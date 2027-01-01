import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { flowSteps, partIds, type Part, type View } from './lessons'
import { hardware } from './hardware'
import { erasable, loom, pulse, ropeRead } from './memory'
import { place, v, type Tag } from './geometry'

export type SceneState = {
  view:View; part?:Part; open:boolean; step:number; word:number; focus:number
  write:0|1; labels:boolean; playing:boolean; paused:boolean
}

export function createComputer(host:HTMLDivElement,initial:SceneState,select:(p:Part)=>void,
  thread:(i:number)=>void,unavailable:()=>void) {
  const canvas=document.createElement('canvas')
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true})
  if(!context) { unavailable(); return }
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  canvas.tabIndex=0
  canvas.setAttribute('aria-label','3D guidance computer. Drag or use arrow keys to orbit. Scroll, pinch or use plus and minus to zoom.')
  host.prepend(canvas)
  const scene=new T.Scene()
  scene.add(new T.HemisphereLight(0xe5f2ff,0x8ca3c2,1.48))
  place(scene,new T.DirectionalLight(0xffeed6,2.22),3,6,4)
  place(scene,new T.DirectionalLight(0xaedaff,2.3),-3,3,-5)
  const camera=new T.PerspectiveCamera(32,1,.04,150)
  const controls=new OrbitControls(camera,canvas)
  controls.enablePan=false
  controls.rotateSpeed=.69
  controls.zoomSpeed=.85
  const machine=hardware(scene), rope=ropeRead(scene), memory=erasable(scene), weave=loom(scene)
  const flowDot=pulse(scene,0x78ffb6,.105)
  const track=new T.Line(new T.BufferGeometry().setFromPoints(Array.from({length:51},()=>v())),
    new T.LineBasicMaterial({color:0x80ffc7,depthTest:false,transparent:true,opacity:.92}))
  track.frustumCulled=false
  track.renderOrder=3
  scene.add(track)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let state=initial, width=1, height=1, frame=0, closed=false, last=0, motion=0
  let open=Number(initial.open), free=false
  const offsets=Object.fromEntries(partIds.map(id=>[id,Number(state.part===id)])) as Record<Part,number>
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  host.append(svg)
  const labels=[...machine.tags,...rope.tags,...memory.tags].map(tag=>{
    const path=document.createElementNS(svg.namespaceURI,'path')
    const dot=document.createElementNS(svg.namespaceURI,'circle')
    const label=document.createElement(tag.part?'button':'span')
    label.className='agc-tag'
    if(tag.part) {
      label.setAttribute('aria-label','Inspect '+tag.name)
      label.onclick=()=>select(tag.part as Part)
    }
    svg.append(path,dot)
    host.append(label)
    return {tag,path,dot,label}
  })
  function project(tags:Tag[],active?:Part) {
    for(const {tag,path,dot,label} of labels) {
      const p=tag.obj.localToWorld(tag.at.clone()).project(camera)
      const x=width*(1+p.x)/2,y=height*(1-p.y)/2
      const hot=tag.part && tag.part===active
      const compact=width<530
      const visible=state.labels && tags.includes(tag) && !!tag.name && p.z<1 && p.z> -1 &&
        x>=0&&x<=width&&y>0&&y<height && (!compact||!tag.part||hot||(!active&&['logic','rope','erasable','interface'].includes(tag.part)))
      label.hidden=!visible
      path.setAttribute('visibility',visible?'visible':'hidden')
      dot.setAttribute('visibility',visible?'visible':'hidden')
      if(!visible) continue
      const side=tag.side
      const color=hot?'#ffba54':tag.color??'#e2ebf6'
      const edge=compact?9:18
      let ty:number
      if(tags===machine.tags) {
        const positions:Record<string,number>={clock:.21,erasable:.34,wiring:.49,interface:.64,rope:.24,power:.58,logic:.79}
        ty=height*positions[tag.part!]
        if(compact) ty=height*({rope:.235,erasable:.275,logic:.76,interface:.72}[tag.part!]??.53)
      } else if(tags===rope.tags) {
        ty=height*([.23,compact ? .37 : .42,.73,.69,.22][tags.indexOf(tag)])
        // Keep the inhibit label above the strand even on short, wide tablets.
        ty=Math.min(ty,height-(compact?86:109))
      } else ty=height*([.48,.22,.77,.46][tags.indexOf(tag)])
      const tx=side<0?edge:width-edge
      label.style.transform='translate('+tx+'px,'+ty+'px) translate('+(side<0?'0':'-100%')+',-50%)'
      label.style.color=color
      label.classList.toggle('hot',!!hot)
      if(label.textContent!==tag.name) label.textContent=tag.name
      const elbow=tx-side*(compact?42:76)
      path.setAttribute('d',`M${tx} ${ty} H${elbow} L${x} ${y}`)
      path.setAttribute('stroke',color)
      dot.setAttribute('cx',String(x))
      dot.setAttribute('cy',String(y))
      dot.setAttribute('r',hot?'5':'3.4')
      dot.setAttribute('fill',color)
    }
  }
  const direction=v()
  let distance=20
  function fit() {
    const ratio=camera.aspect
    const model=state.view==='hardware'||state.view==='flow'
    const read=state.view==='read'
    direction.copy(model?v(.42,.78,1.45):state.view==='erasable'?v(.06,.08,1):v(.65,.26,1)).normalize()
    const units=model?Math.max(state.view==='flow'?10.45:9.55,12.4/ratio):read?Math.max(6.15,10.95/ratio):Math.max(8.94,11.45/ratio)
    distance=units/(2*Math.tan(camera.fov*Math.PI/360))
    controls.minDistance=distance*.21
    controls.maxDistance=distance*2.4
  }
  function preset() {
    free=false
    fit()
    controls.target.set(0,0,0)
    camera.position.copy(direction).multiplyScalar(distance)
    controls.update()
    redraw()
  }
  // Fly into the exposed cartridge, then continue at the enlarged core scale.
  let dive=0
  const start=v(),target=v()
  function update(next:SceneState) {
    const changed=next.view!==state.view
    if(changed||next.step!==state.step||next.write!==state.write||next.word!==state.word) motion=0
    if(changed) {
      if(!reduced && next.view==='read'&&state.view==='hardware') {
        dive=1
        start.copy(camera.position)
        target.copy(machine.anchor('rope'))
        controls.minDistance=.6
      } else dive=0
    }
    state=next
    if(changed&&!dive) preset()
    redraw()
  }
  function redraw() {
    if(!closed&&!frame) frame=requestAnimationFrame(draw)
  }
  function draw(now:number) {
    frame=0
    const dt=Math.min((now-last)/1000,.2)
    last=now
    const {view,step,part,word,write}=state
    if(dive) {
      dive=Math.max(0,dive-dt*1.15)
      const k=(1-dive)**2
      controls.target.copy(target).multiplyScalar(k)
      camera.position.lerpVectors(start,target,k*.95)
      controls.update()
      if(!dive) preset()
      redraw()
    }
    const model=view==='hardware'||view==='flow'||dive>0
    machine.root.visible=model
    rope.root.visible=!dive&&view==='read'
    weave.root.visible=view==='weave'
    memory.root.visible=view==='erasable'
    const flow=view==='flow'
    flowDot.visible=track.visible=flow
    const active=flow?flowSteps[step].to:part
    function ease(a:number,b:number) {
      if(reduced||Math.abs(a-b)<.002) return b
      redraw()
      return T.MathUtils.damp(a,b,7,dt)
    }
    if(!state.paused && !dive && (flow||view==='read'||view==='erasable')) {
      if(!reduced&&(state.playing||motion<1)) {
        motion=state.playing?(motion+dt/1.9)%1:Math.min(1,motion+dt/1.9)
        redraw()
      }
    }
    const t=reduced ? .66 : motion
    if(model) {
      open=ease(open,Number(state.open||flow||!!dive))
      for(const id of partIds) offsets[id]=ease(offsets[id],id===active?(flow ? .54 : 1):0)
      machine.layout(open,offsets)
      if(!free&&!dive) {
        camera.position.copy(direction).multiplyScalar(distance*(.85+open*.15))
        controls.update()
      }
      if(flow) {
        const {from,to}=flowSteps[step]
        const p=machine.anchor(from),q=machine.anchor(to)
        const mid=p.clone().lerp(q,.5).add(v(from===to?-2:0,2.2,1.1))
        const line=new T.QuadraticBezierCurve3(p,mid,q)
        const attr=track.geometry.getAttribute('position')
        line.getPoints(50).forEach((pt,i)=>attr.setXYZ(i,pt.x,pt.y,pt.z))
        attr.needsUpdate=true
        flowDot.position.copy(line.getPoint(t))
      }
    } else if(view==='read') rope.update(step,t,word)
    else if(view==='weave') weave.update(word,state.focus)
    else memory.update(step,t,write)
    renderer.render(scene,camera)
    project(dive?[]:model?machine.tags:view==='read'?rope.tags:view==='erasable'?memory.tags:[],active)
  }
  function resize() {
    width=Math.max(1,host.clientWidth)
    height=Math.max(1,host.clientHeight)
    camera.aspect=width/height
    camera.updateProjectionMatrix()
    renderer.setSize(width,height,false)
    if(!dive) {
      // A user orbit or zoom is relative to the fitted view. Preserve that
      // ratio across layout changes such as turning a phone sideways.
      const previous=distance
      fit()
      if(free) camera.position.multiplyScalar(distance/previous)
      else camera.position.copy(direction).multiplyScalar(distance)
      controls.update()
    }
    redraw()
  }
  const observer=new ResizeObserver(resize)
  observer.observe(host)
  const ray=new T.Raycaster()
  let down:PointerEvent|undefined
  function keydown(e:KeyboardEvent) {
    if(e.altKey||e.metaKey||e.ctrlKey||dive) return
    const moves:Record<string,()=>void>={
      ArrowLeft:()=>controls.rotateLeft(.16),ArrowRight:()=>controls.rotateLeft(-.16),
      ArrowUp:()=>controls.rotateUp(.16),ArrowDown:()=>controls.rotateUp(-.16),
      '+':()=>controls.dollyIn(.82),'-':()=>controls.dollyIn(1.22),Home:preset,
    }
    if(Object.hasOwn(moves,e.key)) { e.preventDefault(); free=true; moves[e.key]() }
  }
  function press(e:PointerEvent) { down=e.isPrimary&&e.button===0?e:undefined }
  function move(e:PointerEvent) {
    if(down&&Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)>5) down=undefined
  }
  function cancel() { down=undefined }
  function pick(e:PointerEvent) {
    move(e)
    if(!down||down.pointerId!==e.pointerId||dive) return
    down=undefined
    const rect=canvas.getBoundingClientRect()
    const x=e.clientX-rect.left,y=e.clientY-rect.top
    ray.setFromCamera(new T.Vector2(2*x/width-1,1-2*y/height),camera)
    if(state.view==='weave') {
      const i=weave.pick(ray,camera,x,y,width,height,e.pointerType==='touch'?9:5)
      if(i!==undefined) thread(i)
    } else if(state.view==='hardware'&&state.open) {
      const hit=ray.intersectObject(machine.root).find(h=>h.object.parent?.userData.part)
      if(hit) select(hit.object.parent!.userData.part)
    }
  }
  controls.addEventListener('start',()=>{free=true})
  controls.addEventListener('change',redraw)
  canvas.addEventListener('keydown',keydown)
  canvas.addEventListener('pointerdown',press)
  canvas.addEventListener('pointermove',move)
  canvas.addEventListener('pointercancel',cancel)
  canvas.addEventListener('pointerup',pick)
  canvas.addEventListener('webglcontextlost',unavailable)
  resize()
  return {
    update,preset,
    zoom(factor:number) { free=true; controls.dollyIn(factor); controls.update() },
    dispose() {
      closed=true
      cancelAnimationFrame(frame)
      observer.disconnect()
      controls.dispose()
      canvas.removeEventListener('keydown',keydown)
      canvas.removeEventListener('pointerdown',press)
      canvas.removeEventListener('pointermove',move)
      canvas.removeEventListener('pointercancel',cancel)
      canvas.removeEventListener('pointerup',pick)
      canvas.removeEventListener('webglcontextlost',unavailable)
      const materials=new Set<T.Material>()
      scene.traverse(o=>{
        if(o instanceof T.Mesh || o instanceof T.Line) {
          o.geometry.dispose()
          materials.add(o.material)
        }
      })
      for(const material of materials) {
        if(material instanceof T.MeshBasicMaterial) material.map?.dispose()
        material.dispose()
      }
      renderer.dispose()
      if(!context.isContextLost()) renderer.forceContextLoss()
      // React can reuse the host for the fallback before this cleanup runs.
      canvas.remove()
      svg.remove()
      for(const {label} of labels) label.remove()
    },
  }
}
