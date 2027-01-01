import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const v = (x=0,y=0,z=0) => new T.Vector3(x,y,z)
export function metal(color:number, shine=.32) {
  return new T.MeshStandardMaterial({color,roughness:.43,metalness:shine})
}
export function place<O extends T.Object3D>(parent:T.Object3D,obj:O,x=0,y=0,z=0) {
  obj.position.set(x,y,z)
  parent.add(obj)
  return obj
}
export function box(parent:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,r=0) {
  const geo = r ? new RoundedBoxGeometry(w,h,d,2,r) : new T.BoxGeometry(w,h,d)
  return place(parent,new T.Mesh(geo,m),x,y,z)
}
export function post(parent:T.Object3D,m:T.Material,x:number,y:number,z:number,r:number,h:number) {
  return place(parent,new T.Mesh(new T.CylinderGeometry(r,r,h,20),m),x,y,z)
}
export function wire(parent:T.Object3D,m:T.Material,r:number,points:T.Vector3[]) {
  const curve = new T.CatmullRomCurve3(points)
  const mesh = place(parent,new T.Mesh(new T.TubeGeometry(curve,Math.max(36,points.length*6),r,8,false),m))
  return {curve,mesh}
}
// Collapse fixed components by material, keeping each selectable assembly independent.
export function batch(group:T.Group) {
  const batches = new Map<T.Material,T.BufferGeometry[]>()
  for(const child of [...group.children]) {
    if(!(child instanceof T.Mesh)) continue
    child.updateMatrix()
    const g = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry
    g.applyMatrix4(child.matrix)
    if(!batches.has(child.material)) batches.set(child.material,[])
    batches.get(child.material)!.push(g)
    group.remove(child)
    if(g!==child.geometry) child.geometry.dispose()
  }
  batches.forEach((pieces,mat)=>{
    group.add(new T.Mesh(mergeGeometries(pieces),mat))
    pieces.forEach(g=>g.dispose())
  })
}
export function plate(parent:T.Group, label:string, x:number,y:number,z:number,w:number,h:number) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = Math.round(512*h/w)
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle='#172028'
  ctx.fillRect(0,0,512,canvas.height)
  ctx.fillStyle='#fff4da'
  ctx.font='bold '+Math.floor(canvas.height*.75)+'px monospace'
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  ctx.fillText(label,256,canvas.height/2,482)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  place(parent,new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map})),x,y,z)
}
export type Tag = {name:string; obj:T.Object3D; at:T.Vector3; side:number; color?:string; part?:string}
