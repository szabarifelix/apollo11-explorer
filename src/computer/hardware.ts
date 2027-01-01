import * as T from 'three'
import { batch, box, metal, place, plate, post, v, wire, type Tag } from './geometry'
import { parts, partIds, type Part } from './lessons'

// Cutaway. Face both trays toward the viewer and expose parts normally sealed in potting.
export function hardware(scene:T.Scene) {
  const root = place(scene,new T.Group())
  const a = place(root,new T.Group()), b = place(root,new T.Group())
  const silver=metal(0xb6bdbe), rim=metal(0xe1e1ce), base=metal(0x384651)
  const brass=metal(0xeeb359), black=metal(0x19212c,.12), enamel=metal(0x356763)
  const copper=metal(0xbf6132), ivory=metal(0xddd2b0), slate=metal(0x667986)
  const tags:Tag[]=[]
  const nodes = {} as Record<Part,T.Group>
  const rests = {} as Record<Part,T.Vector3>
  function part(tray:T.Group,id:Part,position:T.Vector3,at:T.Vector3,side:number) {
    const g = place(tray,new T.Group())
    g.userData.part=id
    nodes[id]=g
    rests[id]=position
    tags.push({name:parts[id].label,obj:g,at,part:id,side})
    return g
  }
  function screw(g:T.Group,x:number,y:number,z:number) {
    post(g,base,x,y,z,.067,.033)
    post(g,rim,x,y+.021,z,.049,.02)
    box(g,black,x,y+.033,z,.074,.006,.014).rotation.y=.68
  }
  for(const tray of [a,b]) {
    box(tray,silver,0,-.39,0,8,.28,4,.09)
    box(tray,base,0,-.24,0,7.78,.11,3.78)
    for(const s of [-1,1]) {
      box(tray,silver,0,-.08,s*1.91,8,.62,.18,.045)
      box(tray,rim,0,.24,s*1.91,7.92,.046,.19)
      box(tray,silver,s*3.91,-.08,0,.18,.62,3.78,.03)
      for(let i=0;i<10;i++) screw(tray,-3.78+i*.84,.27,s*1.91)
      for(let i=0;i<7;i++) {
        const z = i*.51-1.53
        box(tray,slate,4*s,-.09,z,.06,.48,.26,.02)
        screw(tray,s*3.91,.24,z)
      }
      for(const end of [-1,1]){
        box(tray,silver,s*4.01,-.427,end*1.65,.57,.16,.5,.04)
        post(tray,black,s*4.15,-.34,end*1.65,.086,.018)
      }
    }
    box(tray,slate,0,-.285,2.005,7.88,.065,.02)
    box(tray,rim,0,0,0,.15,.47,3.72)
    for(const x of [-3.78,-2.65,-.75,.75,2.65,3.78]) {
      box(tray,base,x,-.01,2.017,.14,.42,.04)
      post(tray,silver,x,.026,2.058,.057,.05).rotation.x=Math.PI/2
    }
    plate(tray,tray===a?'TRAY A':'TRAY B',-3.2,0,2.021,.88,.25)
    if(tray===a) plate(tray,'AGC   /   BLOCK II',1.7,0,2.02,1.65,.23)
    else plate(tray,'MEMORY',-1.69,0,2.02,1.24,.23)
    batch(tray)
  }

  // A raised lip closes the seam around the lower bank when assembled.
  for(const s of [-1,1]) {
    box(a,slate,0,.406,1.97*s,7.99,.254,.06)
    box(a,slate,3.97*s,.406,0,.06,.254,3.9)
  }
  const cover=place(b,new T.Group())
  box(cover,silver,0,.53,0,8.02,.62,4.02,.095)
  box(cover,base,0,.84,0,7.65,.024,3.68,.01)
  box(cover,silver,0,.86,0,7.58,.026,3.61)
  for(const side of [-1,1]) {
    for(let i=0;i<10;i++) screw(cover,-3.78+i*.84,.842,side*1.91)
    for(let i=0;i<7;i++) screw(cover,side*3.91,.842,i*.51-1.53)
    for(const angle of [-1,1]) box(cover,rim,1.91*side,.9,0,4.95,.065,.095,.03).rotation.y=angle*.74
    box(cover,rim,0,.9,side*1.75,7.58,.065,.08)
  }
  box(cover,rim,0,.9,0,.11,.065,3.6)
  plate(cover,'APOLLO GUIDANCE COMPUTER    /    BLOCK II',0,.545,2.02,4.45,.28)
  batch(cover)

  const logic=part(a,'logic',v(),v(2,.44,1.1),1)
  // Two banks of 9 and 15 modules with cutaways exposing the flatpacks.
  for(const s of [-1,1]) for(let i=0;i<(s===1?15:9);i++) {
    const x=s*1.94,z=1.625-i*.206
    box(logic,slate,x,.042,z,3.56,.45,.188)
    box(logic,enamel,x,.276,z,3.49,.04,.18)
    for(let j=0;j<10;j++) {
      const cx=x-1.435+j*.319
      box(logic,brass,cx,.303,z,.174,.02,.164)
      box(logic,black,cx,.336,z,.212,.066,.114)
    }
    for(const k of [-1,1]) box(logic,rim,x+k*1.695,.31,z,.08,.07,.15)
  }
  const io=part(a,'interface',v(-1.94,0,-.74),v(-1.4,.49,0),-1)
  for(let j=0;j<5;j++) {
    const z=(j-2)*.246
    box(io,base,0,.097,z,3.54,.54,.225)
    box(io,ivory,0,.38,z,3.48,.037,.194)
    for(let i=0;i<13;i++) box(io,i%3?slate:copper,-1.5+i*.25,.438,z,.139,.085,.142)
  }
  for(let i=0;i<2;i++) {
    box(io,black,-2.13,0,i*.74-.42,.31,.55,.68,.044)
    box(io,brass,-2.295,0,i*.74-.42,.03,.42,.55)
    for(let j=0;j<5;j++) for(let k=0;k<4;k++) box(io,black,-2.32,k*.095-.142,i*.74-.62+j*.1,.04,.048,.048)
  }
  const power=part(a,'power',v(0,0,-1.595),v(3.24,.52,0),1)
  for(const s of [-1,1]) {
    box(power,slate,s*1.94,.03,0,3.58,.44,.372)
    for(let i=0;i<12;i++) {
      const x=s*(i*.29+.34)
      post(power,i%3===0?brass:silver,x,.37,0,.125,.26)
      post(power,base,x,.509,0,.077,.024)
    }
  }

  const rope=part(b,'rope',v(1.94,0,0),v(.72,.52,.75),1)
  for(let j=0;j<6;j++) {
    const x=(j-2.5)*.595
    box(rope,slate,x,.067,0,.56,.5,3.55,.043)
    box(rope,ivory,x,.32,0,.545,.085,3.52,.025)
    box(rope,black,x,.373,0,.454,.047,2.86)
    for(let k=-2;k<=2;k++) box(rope,k%2?copper:brass,x+k*.077,.425,0,.059,.055,2.8,.015)
    for(let k=-4;k<=4;k++) {
      box(rope,k%2?copper:ivory,x,.466,k*.31,.455,.041,.069)
    }
    for(const s of [-1,1]) screw(rope,x,.375,s*1.59)
    box(rope,brass,x,.04,2.009,.43,.27,.07,.03)
    box(rope,base,x,.045,2.055,.27,.105,.022)
  }
  const ram=part(b,'erasable',v(-1.94,0,.14),v(-1.16,.57,0),-1)
  box(ram,base,0,.127,0,3.55,.61,1.04,.052)
  box(ram,enamel,0,.445,0,3.44,.045,.97)
  for(let j=-2;j<=2;j++) {
    box(ram,copper,0,.49,j*.179,3.38,.03,.028)
    for(let i=-9;i<=9;i++) {
      place(ram,new T.Mesh(new T.TorusGeometry(.059,.021,6,12),black),i*.173,.52,j*.179).rotation.x=-1.05
      if(j===0) box(ram,brass,i*.173,.501,0,.024,.025,.95)
    }
  }
  const clock=part(b,'clock',v(-1.94,0,-1.52),v(-.97,.61,0),-1)
  box(clock,slate,0,.071,0,3.56,.51,.49)
  box(clock,brass,0,.346,0,3.48,.064,.425)
  box(clock,rim,-.79,.504,0,1.58,.28,.36,.12)
  for(let j=0;j<5;j++) post(clock,base,.26+j*.297,.43,0,.108,.22)

  const wiring=part(b,'wiring',v(-1.94,0,1.27),v(-.31,.46,.14),-1)
  for(const z of [-.925,1.23]) {
    const group=z>0?wiring:b
    const x=z>0?0:-1.94
    const offset=z>0?0:z
    for(let j=-1;j<=1;j++) {
      box(group,slate,x,.021,offset+j*.286,3.57,.429,.27)
      box(group,silver,x,.248,offset+j*.286,3.45,.047,.206)
      for(let k=-5;k<=5;k++) post(group,brass,x+k*.286,.315,offset+j*.286,.045,.116)
    }
  }
  for(let i=0;i<9;i++){
    const z=(i-4)*.088
    wire(wiring,[copper,brass,black,ivory][i%4],.032,[
      v(-1.53,.32,z),v(-1.31,.48,z),v(-.54,.47,z*.7),v(.86,.49,-z*.8),v(1.31,.48,z),v(1.54,.32,z)])
  }
  // A visible strip of intertray contacts along the partition.
  for(let j=-7;j<=7;j++) box(a,brass,0,.326,j*.202,.09,.255,.092)
  const mats = {} as Record<Part,T.MeshStandardMaterial[]>
  for(const id of partIds) {
    const g=nodes[id]
    batch(g)
    mats[id]=g.children.map(o=>{
      const mesh=o as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
      return mesh.material=mesh.material.clone()
    })
  }
  function layout(open:number, offsets:Record<Part,number>) {
    cover.visible=open<.72
    cover.position.y=open*8
    a.position.set(0,-.53-open*.8,open*.94)
    b.position.set(0,.53+open*.8,-open*.94)
    for(const id of partIds) {
      const amount=offsets[id]
      const g=nodes[id]
      g.position.copy(rests[id])
      g.position.y+=amount*.82
      g.position.z+=amount*(id==='rope'||id==='logic'?.88:id==='wiring'?.6:0)
      for(const mat of mats[id]) mat.emissive.setHex(0xff931e).multiplyScalar(.43*amount)
    }
    root.updateMatrixWorld()
  }
  function anchor(id:Part) {
    return nodes[id].localToWorld(tags.find(t=>t.part===id)!.at.clone())
  }
  return {root,tags,layout,anchor}
}
