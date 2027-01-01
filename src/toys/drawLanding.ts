import type { Flight } from './landing'

type Brush = CanvasRenderingContext2D
const tau = 2*Math.PI
function ellipse(c: Brush, x:number,y:number,w:number,h:number,fill:string) {
  c.fillStyle=fill
  c.beginPath()
  c.ellipse(x,y,w,h,0,0,tau)
  c.fill()
}
function shape(c: Brush, fill:string, ...points:number[]) {
  c.fillStyle=fill
  c.beginPath()
  for (let i=0;i<points.length;i+=2) c.lineTo(points[i],points[i+1])
  c.closePath()
  c.fill()
}
function path(c:Brush,color:string,width:number,...points:number[]) {
  c.strokeStyle=color
  c.lineWidth=width
  c.beginPath()
  for (let i=0;i<points.length;i+=2) c.lineTo(points[i],points[i+1])
  c.stroke()
}
// Paint the static terrain once at double resolution. All coordinates use an 800 × 432 viewport.
export function landscape() {
  const bg=document.createElement('canvas')
  bg.width=1600
  bg.height=864
  const c=bg.getContext('2d')!
  c.scale(2,2)
  let seed=19690720
  function random() {
    seed=seed*16807%2147483647
    return seed/2147483647
  }
  const sky=c.createLinearGradient(0,0,0,360)
  sky.addColorStop(0,'#02050a')
  sky.addColorStop(1,'#111d2a')
  c.fillStyle=sky
  c.fillRect(0,0,800,432)
  for(let i=0;i<460;i++) {
    const r=random()**4+.23
    ellipse(c,800*random(),320*random(),r,r,`rgba(221,235,255,${.2+random()*.7})`)
  }
  c.save()
  c.translate(670,82)
  c.rotate(-.43)
  c.shadowBlur=36
  c.shadowColor='#609cfb99'
  ellipse(c,0,0,32,32,'#83c6ff')
  c.clip()
  c.shadowBlur=0
  ellipse(c,0,0,30,30,'#407bbc')
  for(let i=0;i<260;i++) {
    const x=random()*66-33, y=random()*66-33
    if(Math.cos(y*.44+x*.16+Math.sin(x*.26))>.25) ellipse(c,x,y,random()*7,random()*2,'#deefffd1')
  }
  const shade=c.createRadialGradient(24,7,16,24,7,51)
  shade.addColorStop(0,'#040916fa')
  shade.addColorStop(.4,'#050d23f2')
  shade.addColorStop(.85,'#08255011')
  shade.addColorStop(1,'#ffffff77')
  c.fillStyle=shade
  c.fillRect(-33,-33,66,66)
  c.restore()
  // Broken ridgelines and sunward facets.
  for(let band=0;band<3;band++) {
    const edge:number[]=[]
    for(let x=0;x<=804;x+=4) {
      const y=303+band*14-(.32+Math.abs(x-428)/420)*(26*Math.sin(x*.016+band*7)+12*Math.cos(x*.047)+6*Math.sin(x*.12)+random()*6+16)
      edge.push(x,y)
    }
    shape(c,['#3d4a5b','#66707d','#89909a'][band],...edge,804,432,0,432)
    for(let i=0;i<edge.length-2;i+=2) {
      const [x,y,a,b]=edge.slice(i,i+4)
      shape(c,b<y?'#d2daeb44':'#0e182aaa',x,y,a,b,x-12+random()*54,y+10+random()*36)
    }
  }
  const ground=c.createLinearGradient(0,309,0,432)
  ground.addColorStop(0,'#a4a8ae')
  ground.addColorStop(.54,'#727882')
  ground.addColorStop(1,'#434956')
  c.fillStyle=ground
  c.fillRect(0,312,800,120)
  for(let i=0;i<6100;i++) {
    const y=random()*120
    c.fillStyle=random()>.5?'#0c0f1b33':'#ffffff33'
    c.fillRect(random()*800,312+y,random()*5+.5,random()*y*.015+.35)
  }
  for(let i=0;i<73;i++) {
    const x=random()*800,y=316+random()*116,r=(y-307)*random()*.43+2
    if(Math.abs(x-460)<95 && Math.abs(y-362)<28) continue
    ellipse(c,x,y,r*1.1,r*.25,'#afafb3')
    ellipse(c,x,y-1,r,r*.23,'#262d39')
    ellipse(c,x+r*.23,y+r*.045,r*.77,r*.16,'#616674')
  }
  for(let i=0;i<64;i++) {
    const x=random()*800,y=320+random()*112,r=random()**3*(y-298)*.32+2
    if(Math.abs(x-460)<105) continue
    shape(c,'#171c26d9',x-r,y,x+r*3,y-3,x+r*1.55,y+r*.25,x,y+r*.2)
    shape(c,'#373d4a',x-r,y,x-r*.6,y-r*.71,x+r*.23,y-r,x+r,y-r*.4,x+r*.93,y)
    shape(c,'#a8acb3',x-r,y,x-r*.6,y-r*.71,x+r*.23,y-r,x-r*.38,y-r*.35)
    shape(c,'#646974',x-r*.38,y-r*.35,x+r*.23,y-r,x+r*.5,y,x-r,y)
  }
  ellipse(c,460,366,83,9,'#171e24')
  shape(c,'#444f58',392,354,528,354,539,366,381,366)
  for (const x of [387,533]) {
    path(c,'#151c25',4,x,365,x,342)
    ellipse(c,x,342,4,4,'#6de5ad')
  }
  path(c,'#8effc3',3,383,365,537,365)
  path(c,'#ccd4d9',1,395,355,525,355)
  c.fillStyle='#061610d9'
  c.fillRect(377,378,166,29)
  c.fillStyle='#9fffd2'
  c.textAlign='center'
  c.font='500 16px Plex,monospace'
  c.fillText('TRANQUILITY BASE',460,398)
  return bg
}

function eagle(c:Brush, thrust:number, time:number) {
  if(thrust>0) {
    const length=12+thrust*.47+4*Math.sin(time*71)
    const jet=c.createLinearGradient(0,12,0,19+length)
    jet.addColorStop(0,'#fffada')
    jet.addColorStop(.4,'#ffb134cf')
    jet.addColorStop(1,'#ff702300')
    c.fillStyle=jet
    c.beginPath()
    c.moveTo(-6,13)
    c.lineTo(0,19+length)
    c.lineTo(6,13)
    c.fill()
  }
  shape(c,'#a6abb4',-4,6,4,6,7,15,-7,15)
  for(const s of [-1,1]) {
    c.save()
    c.scale(s,1)
    path(c,'#efe5c5',2.2,15,0,35,29)
    path(c,'#cda158',1.8,9,10,31,20,19,4)
    path(c,'#ebc585',3,29,30,41,30)
    shape(c,'#cccfd2',17,-6,16,-24,24,-19,25,-8)
    c.restore()
  }
  shape(c,'#ce892e',-23,-6,22,-6,20,10,-19,10)
  for(let i=0;i<7;i++) {
    const x=-20+i*6
    shape(c,['#ffcd63','#935018','#fdaf28'][i%3],x,-5,x+6,-5,x+5,9,x,8)
    shape(c,'#ffe29799',x,-5,x+5,0,x,8)
  }
  path(c,'#141a21',2,-22,-5,22,-5)
  shape(c,'#e1e3df',-17,-7,-19,-22,-10,-32,9,-32,17,-22,17,-7)
  shape(c,'#858d98',6,-31,17,-22,17,-7,9,-7)
  shape(c,'#172635',-15,-22,-4,-27,-5,-16,-15,-15)
  shape(c,'#172635',4,-27,13,-21,14,-15,5,-16)
  shape(c,'#f8f6df',-6,-5,-6,-16,5,-16,5,-5)
  path(c,'#aebac7',1.3,-9,-30,-16,-41,-21,-41)
  ellipse(c,-18,-41,6,2,'#dddfe3')
  path(c,'#d7e2e8',1,8,-27,11,-39)
  path(c,'#eb6150',3,-3,-12,4,-12)
}

export function paint(c:Brush, bg:HTMLCanvasElement, f:Flight) {
  c.drawImage(bg,0,0,800,432)
  const x=460+3.18*f.x, y=334-f.height*4.25
  const active=f.mode==='flying' || f.mode==='paused'
  ellipse(c,x+f.height*.8,363,32+f.height*.22,4,'#06081085')
  c.save()
  c.setLineDash([5,6])
  path(c,'#a7c3d76b',1,x,y+34,x,356)
  c.restore()
  c.save()
  c.translate(x,y)
  c.rotate(f.pitch*Math.PI/180)
  eagle(c,active?f.power:0,f.elapsed)
  c.restore()
  if(active && f.height<9 && f.power>0) {
    for(let i=0;i<40;i++) {
      const u=(f.elapsed*1.6+i*.137)%1
      ellipse(c,x+(i%2?1:-1)*u*93,362-12*Math.sin(Math.PI*u+i*.07),6*u+2,1.7,'#eee8df66')
    }
  }
}
