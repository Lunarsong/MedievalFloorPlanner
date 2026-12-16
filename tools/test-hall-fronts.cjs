const assert=require('node:assert/strict')
const {compile}=require('./plan.cjs')
const {toPlan}=require('./masonry.cjs')
const {walk}=require('./walk.cjs')
const {navigation}=require('./campus-walk.cjs')
const ref=require('../examples/buildings/Refectory.json')
const warden=require('../examples/buildings/Warden.json')
const site=require('../examples/campuses/Asterfell.json')

const fronts=d=>d.plan.filter(([,k])=>k.startsWith('Rose@'))
function face(d,linked=false){
 const [,k]=fronts(d).find(([,k])=>k.includes(',linked')===linked)
 return d.surfaces[k]
}
function checkMesh(d){
 for(const [key,m] of Object.entries(d.surfaces)){
  if(!/^(Rose@|Lancet@|Buttress@|Verge)/.test(key))continue
  assert(m.verts.flat().every(Number.isFinite)&&m.uvs.flat(2).every(Number.isFinite),key)
  for(const [i,f] of m.faces.entries()){
   const [a,b,c]=f.map(i=>m.verts[i])
   const [x,y,z]=b.map((v,i)=>v-a[i]),[u,v,w]=c.map((v,i)=>v-a[i])
   assert(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)>1e-9,key+' collapsed triangle '+i)
  }
 }
}
const projection=m=>m.verts.reduce((d,p)=>Math.max(d,-p[1]),0)
for(const r of [ref,warden]){
 const d=compile(r)
 assert.equal(fronts(d).length,2)
 for(const [,k] of fronts(d))assert(k.includes(r.hallFront))
 // A bridge takes the north porch's place. Neither passage may be obstructed.
 assert(projection(face(d))>3.5)
 assert(projection(face(d,true))<3)
 const nav=walk(d)
 // Pass beside the central instrument in Warden rather than through it.
 for(let y=3;y<39;y+=.15){
  const x=r===warden?20+Math.max(0,Math.min(2,4-Math.abs(y-20))):20
  assert(nav.valid(x,y,0),r.name+' aisle at '+y)
 }
 assert(nav.valid(22,38,0)&&!nav.valid(22.62,38,0))
 assert.equal(d.views.length,r.dormers.length)
 checkMesh(d)
 const local=compile({...r,overrides:{'Rose/Floor0/0/-16/0/0':{glazing:'open'}}})
 const glazed=m=>m.materials.some(k=>k.includes('Glass'))
 assert(!glazed(face(local))&&glazed(face(local,true)))
}
const nav=walk(compile(ref))
assert(!nav.valid(34.25,30,0)&&nav.valid(33.65,30,0)&&nav.valid(36.5,30,0))
const layout=navigation(compile({...site,nodes:site.nodes.filter(n=>n.id==='Refectory'),links:[],gardens:false,approach:0}))
assert(layout.can(30,-52)&&!layout.can(32.62,-52)&&!layout.can(44.25,-44))

// The side lights must stop under the transverse wall rib. Removing the
// ceiling releases the full height without changing the width of the hall.
function shoulder(vault){
 const m=face(compile({...warden,vault}))
 let high=0
 for(const [i,f] of m.faces.entries())if(m.materials[i].includes('Glass')){
  for(const j of f)if(m.verts[j][0]>5.25)high=Math.max(high,m.verts[j][2])
 }
 return high
}
const underRib=shoulder('rib')
assert(underRib>9&&underRib<10.4&&shoulder('none')>11.5)

const seed=toPlan({type:'hall',palette:'ivory',portal:'carved',vault:'rib'})
assert.deepEqual(compile(seed).plan,compile({...seed,hallFront:'classic'}).plan)
for(const bad of ['invalid',null])assert.throws(()=>compile({...seed,hallFront:bad}),/hall front/)
for(const hallFront of ['radiant','collegiate','sunburst']){
 const resize=(n,storeyHeight=11.5)=>compile({...seed,hallFront,storeyHeight,rows:Array(16).fill('#'.repeat(n)),gables:[[4,15,'S'],[4,0,'N']]})
 const d=resize(9)
 assert(fronts(d)[0][1].includes(hallFront))
 checkMesh(d)
 assert(!fronts(resize(8))[0][1].includes(hallFront))
 assert(!fronts(resize(9,11)).some(([,k])=>k.includes(hallFront)))
}
// A path leaves the doorway clear for a shallow carved surround. The
// arcaded passage on the far side supplies its own entrance vault.
const ember=require('../examples/buildings/Emberhall.json')
const sun=compile(ember)
checkMesh(sun)
assert.equal(fronts(sun).filter(([,k])=>k.includes('sunburst')&&k.includes('linked')).length,2)
const arches=d=>d.plan.filter(([,k])=>k==='Archivolt@sunburst').map(p=>p[5])
assert.deepEqual(arches(sun),[0])
assert.deepEqual(arches(compile({...ember,abutments:['0-1','2-1']})),[])
const aisle=walk(sun)
for(let y=4;y<36;y+=.125)assert(aisle.valid(20,y,0),'Emberhall aisle at '+y)
const crown=face(sun,true)
const peak=s=>crown.verts.reduce((h,[x,,z])=>x*s>7?Math.max(h,z):h,0)
assert(peak(1)>peak(-1)+2&&peak(-1)>ember.storeyHeight+4)
assert(crown.materials.includes('JewelGlass'))
for(const glazing of ['open','clear']){
 const m=face(compile({...ember,glazing,storeyHeight:16.6,vault:'none'}),true)
 assert(!m.materials.includes('JewelGlass'))
 assert.equal(m.materials.some(k=>k.includes('Glass')),glazing==='clear')
}
const lit=d=>d.plan.some(([,k])=>k.startsWith('Chandelier@')&&k.endsWith('@sunburst'))
assert(lit(sun)&&!lit(compile({...ember,gables:[]})))
// Painting the same entrance on another face rotates both the ornament
// and the stonework used by the exterior walk.
for(const [front,x,y] of [['N',5,0],['S',5,11],['W',0,6],['E',11,6]]){
 const d=compile({...seed,rows:Array(12).fill('#'.repeat(12)),front,gables:[[x,y,front]],hallFront:'radiant'})
 const [,key,u,v,,turn]=fronts(d)[0],a=turn*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
 assert(key.includes('radiant'))
 assert(d.roofs.some(q=>q.edges.some(e=>e.hallFront==='radiant'&&e.side===front)))
 const nav=walk(d)
 for(let j=-4;j<3;j+=.125)assert(nav.valid(u-j*s,-v-j*c,0),front+' passage')
 assert(!nav.valid(u+2.62*c+2*s,-v-2.62*s+2*c,0),front+' pier')
}
console.log('Hall entrances, linked thresholds, projections in Plan and Layout, glazing overrides, vault headroom and smaller spans passed.')
