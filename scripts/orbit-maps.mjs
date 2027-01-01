// Optional offline bake. Run with Node 22+ at the project root. No input files.
// Equirectangular maps, Greenwich / the lunar near-side meridian at u = .5.
import { deflateSync, crc32 } from 'node:zlib'
import { writeFileSync } from 'node:fs'

function uint(n) {
  const b = Buffer.alloc(4)
  b.writeUInt32BE(n)
  return b
}
function chunk(type, bytes) {
  const data = Buffer.concat([Buffer.from(type), bytes])
  return Buffer.concat([uint(bytes.length), data, uint(crc32(data))])
}
function bake(name, width, pixel, height = width / 2) {
  const rows = Buffer.alloc((width * 3 + 1) * height)
  let i = 0
  for (let y = 0; y < height; y++) {
    i++
    for (let x = 0; x < width; x++) {
      const rgb = pixel(x, y, x * 360 / width - 180, 90 - y * 360 / width)
      for (const n of rgb) rows[i++] = Math.min(255, Math.max(0, Math.round(n)))
    }
  }
  writeFileSync('src/orbits/' + name + '.png', Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([uint(width), uint(height), Buffer.from([8,2,0,0,0])])),
    chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0)),
  ]))
}

let seed = 19690720
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 2 ** 32
}
const table = Float32Array.from({ length: 65536 }, () => random() - .5)
const sample = (x,y) => table[(x & 255) + ((y & 255) << 8)]
const mix = (a,b,t) => a + (b-a)*t
const clamp = n => Math.min(1, Math.max(0, n))
const smooth = t => t*t*(3-2*t)
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y)
  const u = smooth(x-i), v = smooth(y-j)
  return mix(mix(sample(i,j), sample(i+1,j), u), mix(sample(i,j+1),sample(i+1,j+1),u),v)
}
function fractal(x,y,n=6) {
  let s = 0, f = 1
  for (let i=0; i<n; i++, f*=.64, x*=2, y*=2) s+=noise(x,y)*f
  return s
}

// Displaced outlines of the near-side basalt plains. Large impacts precede
// small ones so later craters can cut through older rims.
const basins = [[-18,33,23,18],[-47,16,19,29],[-32,-11,19,12],[-59,-31,10,9],
  [17,27,12,11],[31,8,14,12],[51,-6,9,13],[59,17,9,7],[34,-16,8,6],
  [-15,-22,14,10],[-39,-24,8,8],[-1,8,10,7],[-13,56,35,6],[92,1,7,13]]
const w = 2048, h = w/2
const terrain = new Float32Array(w*h), rock = new Float32Array(w*h)
const index = (x,y) => ((x+w)%w) + Math.max(0,Math.min(h-1,y))*w
for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
  const i = index(x,y)
  const a = fractal(x/64,y/64), b = fractal(x/30,y/30)
  const lon = x*360/w-180 + a*5, lat = 90-y*180/h + b*4
  let sea = 0
  for (const [cx,cy,rx,ry] of basins) {
    sea = Math.max(sea,clamp((1.08-((lon-cx)/rx)**2-((lat-cy)/ry)**2)*4))
  }
  const fine = fractal(x/9,y/9,4)
  terrain[i] = (1.5*a + .75*b + .4*fine + .15*random())*(1-.82*sea) - sea
  rock[i] = 161 + 32*a + 16*b + 25*fine + 28*random() - sea*54
}
function impact(cx,cy,r,rays=false) {
  const stretch = Math.max(.15,Math.sin(cy/h*Math.PI))
  const size = Math.ceil(r*(rays? 14:1.75))
  const angle = random()*10
  for(let dy=-size;dy<=size;dy++) for(let dx=-Math.ceil(size/stretch);dx<=size/stretch;dx++) {
    const i = index(cx+dx,cy+dy)
    const d = Math.sqrt((dx*stretch)**2+dy*dy)/r
    if(rays && d<14) {
      const t = Math.atan2(dy,dx*stretch)+angle
      rock[i] += 126*(.25+random())*(.28+Math.abs(Math.cos(t*14+Math.sin(7*t)*2))**18)*Math.exp(-d*.26)
    }
    if (d>=1.75) continue
    const rim = Math.exp(-((d-1)**2)*32)
    const bowl = Math.min(0,d*d-1)
    const peak = r>8 ? Math.exp(-d*d*30):0
    terrain[i] += r*(.12*rim + .29*bowl + .12*peak)
    rock[i] += 24*rim + 15*bowl + 28*peak
  }
}
for(let n=0;n<89000;n++) {
  const x = Math.floor(random()*w), y = Math.floor(random()*h)
  const r = Math.min(23,.85/(random()+.0005)**.53)
  if (random() < Math.sin(y*Math.PI/h) && (rock[index(x,y)]>150 || r<3)) impact(x,y,r)
}
for (const [lon,lat,r] of [[-11,-43,10],[-20,10,10],[-47,24,5],[61,-43,8]]) {
  impact(Math.round((lon+180)*w/360),Math.round((90-lat)*w/360),r,true)
}
// Pack tangent-space slopes and reflectance into one linear RGB texture.
bake('regolith',w,(x,y) => [
  128+83*(terrain[index(x-1,y)]-terrain[index(x+1,y)])/Math.max(.15,Math.sin(y*Math.PI/h)),
  128+83*(terrain[index(x,y+1)]-terrain[index(x,y-1)]),
  rock[index(x,y)],
])

// Orthographic near side for the lightweight, two-dimensional orbit sandbox.
bake('moon-disc',640,(x,y) => {
  const u=(x-320)/320, v=(y-320)/320
  const z=Math.sqrt(Math.max(0,1-u*u-v*v))
  const a=Math.round(w*(.5+Math.atan2(u,z)/(2*Math.PI))), b=Math.round(h*(.5+Math.asin(v)/Math.PI))
  const relief=.44*(terrain[index(a+1,b)]-terrain[index(a-1,b)])+.21*(terrain[index(a,b+1)]-terrain[index(a,b-1)])
  const sun=-.77*u-.36*v+.53*z
  const light=rock[index(a,b)]*(.09+clamp(6*sun+.5)*(.14+Math.max(0,sun+relief)**.7))
  return [light+4,light+7,light+12]
},640)

// Hand-drawn continental silhouettes, noise-displaced coasts and cloud bands.
const continents = [
  [-168,66,-150,71,-129,68,-97,73,-80,70,-92,56,-77,63,-55,50,-66,46,-82,32,-80,24,-95,30,-98,20,-82,9,-79,7,-106,20,-124,43,-125,52,-145,61,-166,54],
  [-81,9,-66,11,-52,4,-35,-6,-45,-24,-53,-33,-67,-55,-74,-46,-70,-22,-81,-5],
  [-73,79,-22,82,-17,69,-46,59,-60,66],
  [-17,15,-9,34,10,37,33,31,42,12,52,10,40,-9,34,-23,18,-35,12,-20,9,4,-10,5],
  [-10,36,-9,44,3,47,10,55,6,62,28,71,42,65,57,71,105,76,125,70,178,67,157,58,139,52,122,34,108,19,103,4,91,22,78,7,67,24,57,26,47,12,35,29,25,42,14,45,6,42],
  [113,-23,121,-17,135,-12,146,-17,154,-29,145,-39,132,-32,116,-36],
  [95,5,117,6,126,-6,151,-4,150,-11,106,-8],[130,32,144,45,141,34],
  [-7,50,-5,59,1,52],[44,-25,50,-15,49,-25],
]
function inside(x,y,poly) {
  let hit=false
  for(let i=0,j=poly.length-2;i<poly.length;j=i,i+=2) {
    const yi=poly[i+1], yj=poly[j+1]
    if((yi>y)!=(yj>y) && x < (poly[j]-poly[i])*(y-yi)/(yj-yi)+poly[i]) hit=!hit
  }
  return hit
}
bake('blue-marble',1024,(x,y,lon,lat) => {
  const a = fractal(x/32,y/32), b = fractal(x/11,y/11)
  const land = continents.some(c => inside(lon+a*4,lat+b*4,c))
  const desert = clamp((14-Math.abs(Math.abs(lat)-24)+a*18)/12)
  const frost = clamp((Math.abs(lat)-65+b*15)/12)
  const ocean = [10,53+14*a,109+23*a]
  const soil = [61+desert*134+b*56,94+desert*73+b*54,78+desert*52+b*35]
  const vapour = fractal(x/56+a*.54,y/18+b*.48,8) + .25*fractal(x/6,y/4)
  const cloud = Math.max(frost,clamp((vapour+.09)*1.48))
  return (land?soil:ocean).map((v,i)=>mix(v,236+8*i,cloud))
})
