import * as T from 'three'
import { box, metal, place, post, v, wire, type Tag } from './geometry'
import { coreSteps, readSteps, routes, type Route } from './lessons'

const mint=0x54ffb1, gold=0xffac36, blue=0x62baff, red=0xff6776
function lead(color:number) {
  const m=metal(color,.16)
  m.emissive.setHex(color).multiplyScalar(.21)
  return m
}
function ring(parent:T.Group,radius:number,x:number,y:number,z:number) {
  const group=place(parent,new T.Group(),x,y,z)
  const body=metal(0x465361)
  place(group,new T.Mesh(new T.TorusGeometry(radius,radius*.245,24,80),body))
  const trim=metal(0x9ba9b8)
  for(const s of [-1,1]) {
    place(group,new T.Mesh(new T.TorusGeometry(radius,radius*.022,8,80),trim),0,0,s*radius*.244)
  }
  return {group,body}
}
export function pulse(parent:T.Object3D,color:number,r=.085) {
  const dot=place(parent,new T.Mesh(new T.SphereGeometry(r,16,12),new T.MeshBasicMaterial({color:0xffffff})))
  place(dot,new T.Mesh(new T.SphereGeometry(r*1.9,16,12),new T.MeshBasicMaterial({color,transparent:true,opacity:.42,depthWrite:false})))
  return dot
}

export function ropeRead(scene:T.Scene) {
  const root=place(scene,new T.Group())
  const center=ring(root,1.04,0,0,0)
  center.group.rotation.y=Math.PI/2
  const marker=place(center.group,new T.Group(),0,0,.31)
  const field=new T.MeshBasicMaterial({color:0xffd38b})
  place(marker,new T.Mesh(new T.TorusGeometry(1.04,.036,8,48,Math.PI*1.55),field))
  place(marker,new T.Mesh(new T.ConeGeometry(.123,.295,16),field),1.04,-.045,0).rotation.z=Math.PI
  const neighbors=[-1,1].map(s=>{
    const core=ring(root,.84,s*2.98,0,0)
    core.group.rotation.y=Math.PI/2
    return core
  })
  const through=lead(mint), around=lead(gold), drive=lead(blue), inhibit=lead(red)
  const run=(mat:T.Material,y:number,z:number,bypass:number,r:number)=>{
    const points=[-4.89,-3,-1.99,-1.1,-.45,0,.45,1.1,1.99,3,4.89].map(x=>{
      const f=Math.max(0,Math.min(1,(1.99-Math.abs(x))/1.36))
      return v(x,y+bypass*f,z)
    })
    return wire(root,mat,r,points)
  }
  const set=run(drive,-.35,0,0,.057)
  const blocked=run(inhibit,-.11,.18,-1.64,.052)
  const signal=run(through,.17,.32,0,.062)
  run(around,.42,-.02,1.36,.058)
  const dots=[pulse(root,blue),pulse(root,red),pulse(root,mint)]
  const tags:Tag[]=[
    {name:'Around · 0',obj:root,at:v(-.34,1.78,-.02),side:-1,color:'#ffba54'},
    {name:'Through · 1',obj:root,at:v(1.05,.17,.32),side:1,color:'#6de5ad'},
    {name:'Inhibit',obj:root,at:v(.32,-1.75,.18),side:1,color:'#ff9399'},
    {name:'Set / reset',obj:root,at:v(-1.98,-.35,0),side:-1,color:'#8bcbff'},
    {name:'Selected core',obj:root,at:v(0,.93,-.45),side:1},
  ]
  function update(step:number,t:number,word:number) {
    const id=readSteps[step].id
    const blocking=id==='inhibit'||id==='set'
    const resetting=id==='reset'||id==='sense'
    const bits=routes(word)
    // An odd-parity strand always contains both paths. With uniform
    // data, the check wire is the only example of the opposite route.
    tags[0].name=bits.includes('around')?'Around · 0':'Parity · 0'
    tags[1].name=bits.includes('through')?'Through · 1':'Parity · 1'
    through.emissiveIntensity=id==='sense'?3:1
    marker.visible=id==='set'||id==='reset'
    marker.rotation.y=id==='reset'?Math.PI:0
    // Mirroring the arrow about Y also reverses its apparent rotation.
    marker.rotation.z=-t*2*Math.PI
    field.color.setHex(id==='set'?gold:mint)
    drive.emissiveIntensity=id==='set'||id==='reset'?3:.45
    inhibit.emissiveIntensity=blocking?3:.25
    for(const n of neighbors) n.body.emissive.setHex(blocking?0x60131d:0)
    center.body.emissive.setHex(id==='set'?0x975009:resetting?0x116f52:0x1d4762)
    center.body.emissiveIntensity=id==='address'?1+.73*Math.sin(t*Math.PI):1
    dots[0].visible=id==='set'||id==='reset'
    dots[1].visible=blocking
    dots[2].visible=id==='sense'
    dots[0].position.copy(set.curve.getPointAt(id==='reset'?1-t:t))
    dots[1].position.copy(blocked.curve.getPointAt(1-t))
    dots[2].position.copy(signal.curve.getPointAt(.5+t*.5))
  }
  return {root,tags,update}
}

export function loom(scene:T.Scene) {
  const root=place(scene,new T.Group())
  const core=ring(root,1.57,0,0,0)
  core.group.rotation.y=Math.PI/2
  const brass=metal(0xefbb75), rail=metal(0x737f88)
  for(const s of [-1,1]) box(root,rail,4.44*s,0,0,.2,5.56,.31,.055)
  const wires=routes(0).map((_,i)=>{
    const y=(7-i)*.36
    for(const s of [-1,1]) {
      const pin=post(root,brass,4.44*s,y,.22,.096,.19)
      pin.rotation.x=Math.PI/2
      pin.userData.bit=i
    }
    function path(route:Route) {
      const inside=route==='through'
      const height=inside?y*.38:Math.sign(y||1)*(2.19+Math.abs(y)*.28)
      const z=inside?.18:(i%3-.5)*.13
      const points=[-4.44,-3.3,-1.33,-.65,0,.65,1.33,3.3,4.44].map(x=>{
        const f=Math.min(1,(4.44-Math.abs(x))/3.11)
        return v(x,y+(height-y)*f,.21+(z-.21)*f)
      })
      const mat=lead(inside?mint:gold)
      const {mesh}=wire(root,mat,.041,points)
      mesh.userData.bit=i
      return mesh
    }
    return {through:path('through'),around:path('around')}
  })
  function update(word:number,focus:number) {
    routes(word).forEach((route,i)=>{
      const pair=wires[i]
      pair.through.visible=route==='through'
      pair.around.visible=route==='around'
      for(const mesh of [pair.through,pair.around]) {
        const mat=mesh.material as T.MeshStandardMaterial
        mat.emissiveIntensity=focus===i?3:.64
        mat.color.setHex(mesh===pair.through?mint:gold).multiplyScalar(focus===-1||focus===i?1:.54)
      }
    })
  }
  // At phone scale a wire can be just two pixels wide. For a near miss,
  // measure distance to the projected centre lines of the visible routes.
  function pick(ray:T.Raycaster,camera:T.Camera,x:number,y:number,width:number,height:number,tolerance:number) {
    const hit=ray.intersectObjects(root.children.filter(c=>c.visible))[0]
    if(hit?.object.userData.bit!=null) return hit.object.userData.bit as number
    if(hit?.object.parent===core.group) return // the ring hides part of the path
    const pointer=v(x,y,0),line=new T.Line3(),nearest=v()
    let best=tolerance*tolerance,bit:number|undefined
    for(const [i,pair] of wires.entries()) {
      const mesh=pair.through.visible?pair.through:pair.around
      const {path,tubularSegments}=mesh.geometry.parameters
      for(let j=0;j<=tubularSegments;j++) {
        const p=path.getPointAt(j/tubularSegments).applyMatrix4(mesh.matrixWorld).project(camera)
        line.end.set(width*(1+p.x)/2,height*(1-p.y)/2,0)
        if(j && p.z>=-1 && p.z<=1) {
          const d=line.closestPointToPoint(pointer,true,nearest).distanceToSquared(pointer)
          if(d<best) { best=d; bit=i }
        }
        line.start.copy(line.end)
      }
    }
    return bit
  }
  return {root,update,pick}
}

export function erasable(scene:T.Scene) {
  const root=place(scene,new T.Group())
  const row=lead(blue),col=lead(gold),sense=lead(mint),inhibit=lead(red)
  const quiet=metal(0x495b70)
  const normal=v(.55,.55,1).normalize()
  for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) {
    if(!i&&!j) continue
    const other=ring(root,.51,i*2.63,j*2,0)
    other.group.quaternion.setFromUnitVectors(v(0,0,1),normal)
  }
  const center=ring(root,1,0,0,0)
  center.group.quaternion.setFromUnitVectors(v(0,0,1),normal)
  const arrow=place(center.group,new T.Group(),0,0,.34)
  const arrowMat=new T.MeshBasicMaterial({color:mint})
  place(arrow,new T.Mesh(new T.TorusGeometry(1,.048,8,56,Math.PI*1.55),arrowMat))
  place(arrow,new T.Mesh(new T.ConeGeometry(.15,.34,20),arrowMat),1,-.085,0).rotation.z=Math.PI
  for(const i of [-1,1]) {
    wire(root,quiet,.025,[v(-4,i*2,0),v(4,i*2,0)])
    wire(root,quiet,.025,[v(i*2.63,-3,.08),v(i*2.63,3,.08)])
  }
  const x=wire(root,row,.056,[v(-4,0,0),v(4,0,0)])
  const y=wire(root,col,.056,[v(0,-3,.1),v(0,3,.1)])
  const pick=wire(root,sense,.043,[v(-3.83,-2.8,.1),v(-1.6,-1.35,.1),v(0,0,.23),v(1.6,1.35,.1),v(3.83,2.8,.1)])
  const hold=wire(root,inhibit,.043,[v(-3.8,-1.3,.3),v(-1.7,-.63,.3),v(0,.12,.3),v(1.7,.84,.3),v(3.8,1.4,.3)])
  const dots=[pulse(root,blue),pulse(root,gold),pulse(root,mint),pulse(root,red)]
  const tags:Tag[]=[
    {name:'Row · ½',obj:root,at:v(-3.35,0,0),side:-1,color:'#8bcbff'},
    {name:'Column · ½',obj:root,at:v(0,2.47,.1),side:1,color:'#ffba54'},
    {name:'Sense',obj:root,at:v(-2,-1.62,.1),side:-1,color:'#6de5ad'},
    {name:'',obj:root,at:v(2,.92,.3),side:1,color:'#ff9399'},
  ]
  function update(step:number,t:number,write:0|1) {
    const {id,value}=coreSteps(write)[step]
    const active=id!=='hold'&&id!=='select'
    const read=id==='read'
    hold.mesh.visible=!write&&(id==='write'||id==='restore')
    tags[3].name=hold.mesh.visible?'Inhibit':''
    arrow.rotation.y=value?0:Math.PI
    arrow.rotation.z=active&&write ? -t*Math.PI*2 : 0
    arrowMat.color.setHex(value?mint:gold)
    center.body.emissive.setHex(value?0x125c46:0x724314)
    row.emissiveIntensity=col.emissiveIntensity=active?2.4:.12
    dots[0].visible=dots[1].visible=active
    dots[2].visible=read&&!!write
    dots[3].visible=hold.mesh.visible
    dots[0].position.copy(x.curve.getPointAt(read?1-t:t))
    dots[1].position.copy(y.curve.getPointAt(read?1-t:t))
    dots[2].position.copy(pick.curve.getPointAt(.5+t*.5))
    dots[3].position.copy(hold.curve.getPointAt(1-t))
  }
  return {root,tags,update}
}
