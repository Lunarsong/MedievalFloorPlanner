// Compare actual meshes and placements across the building/layout boundary.
const assert=require('node:assert/strict')
const fs=require('node:fs'),{createHash}=require('node:crypto')
const {solve,compile,dirs}=require('./plan.cjs')
const {layout,replaceDesign}=require('./campus.cjs')
const {walk}=require('./walk.cjs')
const {navigation}=require('./campus-walk.cjs')
const stock=require('../models/local-meshes.json')
const house=require('../examples/plans/Vesper.json')
const site=require('../examples/campuses/VesperCourt.json')
const hashes=new WeakMap()
function hash(m){
 if(!hashes.has(m))hashes.set(m,createHash('sha256').update(JSON.stringify(m)).digest('hex'))
 return hashes.get(m)
}
function compare(r){
 const d=compile(r),placed=new Map(d.components.map((c,i)=>[c.id,d.plan[i]]))
 // Opening and saving a stock layout should not rewrite its metadata.
 assert.deepEqual(d.recipe,r,r.name+' recipe round trip')
 assert.equal(placed.size,d.plan.length)
 let count=0
 for(const b of layout(r).blocks){
  const own=compile(JSON.parse(JSON.stringify(b.design)))
  const grid=b.type==='plan'
  const [dx,dy]=b.at.map((v,i)=>v+(b.offset?.[i]||0))
  for(const [i,[layer,key,x,y,z,a]] of own.plan.entries()){
   if(layer==='Street')continue
   const c=own.components[i],id=b.id+'/'+c.id
   const row=placed.get(id)
   assert(row,id)
   // Layout opens both halves into the room. Check the expected handedness
   // independently of the hinge data exported with each component.
   const swing=c.kind==='CollegeRightDoor'?-90:c.kind==='CollegeLeftDoor'||grid&&/Door$/.test(c.kind)?90:0
   assert.deepEqual(row,[layer.replace(/^Floor/,'Deck'),row[1],x+dx,y+dy,z+(grid?.30:0),a+swing],id)
   assert.equal(hash(d.surfaces[row[1]]),hash(own.surfaces[key]||stock[key]),id+' '+key)
   count++
  }
 }
 console.log(r.name,count,'matching placements')
}
function all(kind){return fs.readdirSync(__dirname+'/../examples/'+kind).filter(f=>f.endsWith('.json')).map(f=>require('../examples/'+kind+'/'+f))}
for(const r of all('campuses'))compare(r)
const design=layout(site).blocks[1].design
const glass=compile(design).components.find(c=>c.fields.includes('glazing'))
assert(glass)
const edit={...design,name:'Sapphire',rooms:{1:'library'},overrides:{[glass.id]:{shade:80,glazing:'clear'}}}
const revised=replaceDesign(site,'Sundial',edit)
assert.deepEqual(layout(revised).blocks[1].design,edit)
compare(revised)
assert.deepEqual(site.nodes[0].plan,house)
assert.throws(()=>layout(replaceDesign(site,'Vesper',{...house,bays:house.bays.slice(2)})),/centred ground door/)
const nav=navigation(compile(site))
const p={x:-5,y:-10,z:.30,f:0}
for(const sign of [1,-1])for(let i=0;i<340;i++)assert(nav.move(p,p.x+sign*.05,p.y),'walk blocked at '+p.x)
assert(Math.abs(p.z-.30)<1e-6)
for(const H of [2.9,6.1,NaN])assert.throws(()=>solve({...house,storeyHeight:H}))
let climbs=0
for(const r of all('plans')){
 const d=compile({...r,storeyHeight:5})
 assert.equal(d.recipe.storeyHeight,5)
 for(const shaft of d.flights){
  climb(d,shaft)
  climbs+=d.last
 }
 assert.equal(d.plan.filter(row=>row[1]==='StairBase').length,d.flights.length)
 for(const [,key,,,z] of d.plan)assert(Number.isFinite(z)&&(d.surfaces[key]||stock[key]))
}
// Trace both lanes from the foot to the loft and back. Include the
// four cardinal orientations so a mirrored or misplaced well fails.
function climb(d,shaft=d.stairs){
 const nav=walk(d),H=d.recipe.storeyHeight
 const {s,x,y}=shaft,[u,v]=dirs[s]
 const pos=(a,t)=>[2*x+1+u*(t-1)-v*(a-1),2*y+1+v*(t-1)+u*(a-1)]
 const route=H<4.25?[[1,-.48],[1,4.48]]:[[.575,-.48],[.575,3.39],[1.425,3.39],[1.425,-.48]]
 const [a,b]=pos(...route[0])
 let p={x:a,y:b,h:0}
 function go(row){
  const [X,Y]=pos(...row)
  p=nav.advance(p,X-p.x,Y-p.y)
  assert(Math.hypot(p.x-X,p.y-Y)<1e-6,JSON.stringify({s,H,p,X,Y}))
 }
 for(const dir of [1,-1]){
  if(dir<0)route.reverse()
  for(let k=1;k<=d.last;k++){
   if(k>1&&H<4.25)break
   route.forEach(go)
   assert(Math.abs(p.h-(dir>0?k:d.last-k)*H)<1e-6)
  }
 }
}
for(const H of [3,3.6,4.2,4.3,5,6])for(const [s,[u,v]] of Object.entries(dirs))
 climb(compile({rows:Array(7).fill('#######'),stair:[3,3,s],floors:2,storeyHeight:H}))
console.log(climbs,'5 m stairs in both directions, individual edits and doorway connections passed')
