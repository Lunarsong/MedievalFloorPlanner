// Trace the floor at walking height from the main landing and check
// both sides of every threshold, including the translated site geometry.
const assert=require('node:assert/strict')
const {compile}=require('./plan.cjs')
const {navigation}=require('./campus-walk.cjs')
const {walk}=require('./walk.cjs')
const {layout}=require('./campus.cjs')
const star=require('../examples/buildings/Starspire.json')
let rooms=0
function verify(d){
 const nav=navigation(d),walker=walk(d),core=d.levels[0].core
 const {at:[x,y],lookouts}=core,top=d.recipe.floors-1
 const decks=d.decks.filter(b=>b.lookout!=null)
 assert(lookouts.length>0)
 assert.equal(decks.length,lookouts.reduce((n,q)=>n+top+1-q.start,0))
 assert.equal(d.components.filter(c=>c.kind==='Satellite').length,lookouts.length)
 assert.equal(d.components.filter(c=>c.kind==='Lookout').length,decks.length*5)
 for(const f of new Set(decks.map(d=>d.floor)))verifyFloor(f)
 function verifyFloor(f){
  // A clear threshold alone does not catch a bookcase closing off a
  // diagonal route. Flood from the landing on a 25 cm grid.
  const queue=[[0,0]],seen=new Set(['0,0'])
  for(const [a,b] of queue){
   for(const [u,v] of [[a-1,b],[a+1,b],[a,b-1],[a,b+1]]){
    const id=u+','+v
    if(seen.has(id))continue
    seen.add(id)
    if(nav.can(x+u/4,y+v/4,f))queue.push([u,v])
   }
  }
  for(const {rank,side,center:[a,b],p,dx,dy,polygon} of lookouts){
   if(lookouts[rank].start>f)continue
   const deck=decks.find(d=>d.floor===f&&d.lookout===rank)
   assert.equal(deck.floor,f)
   assert.deepEqual(deck.polygon,polygon)
   assert(queue.some(([u,v])=>Math.hypot(u/4-a,v/4-b)<.22),side+' turret isolated')
   const pose=walker.spawn('lookout:'+rank+(f===top?'':':'+f))
   assert.deepEqual([pose.x,-pose.y,pose.h],[x+a,y+b,f*5])
   assert(!nav.can(x+a+dx*(p-.08),y+b+dy*(p-.08),f),side+' passes through a window')
   if(f&&f===lookouts[rank].start)assert(!nav.can(x+a,y+b,f-1),side+' has a phantom deck below')
   const h=p+1.18
   const inside=walker.advance(pose,-dx*h,dy*h)
   assert(Math.hypot(pose.x-inside.x-dx*h,pose.y-inside.y+dy*h)<.001,side+' blocked arch')
   const back=walker.advance(inside,dx*h,-dy*h)
   assert(Math.hypot(back.x-pose.x,back.y-pose.y)<.001&&back.h===pose.h)
   rooms++
  }
 }
}
const moon=require('../examples/buildings/Moonwatch.json')
for(const [turretLevels,starts] of [['stepped',[1,2,3]],['double',[2,2,2]],['full',[0,0,0]]]){
 const doc=compile({...moon,turretLevels})
 verify(doc)
 assert.deepEqual(doc.levels[0].core.lookouts.map(q=>q.start),starts)
 const fitted=doc.decks.filter(d=>d.lookout!=null&&d.use!=='empty')
 assert.equal(fitted.length,doc.components.filter(c=>c.kind==='TurretFit').length)
 for(const d of fitted)assert.equal(d.use,moon.turretRooms[d.lookout+':'+d.floor])
}
// The corbel needs one clear bay beneath the last room. A painted
// north window interrupts that stack alone, even with a full-height rule.
const limited=compile({...moon,turretLevels:'full',bays:[[0,5,2,'N','window']]})
assert.deepEqual(limited.levels[0].core.lookouts.map(q=>q.start),[0,0,2])
verify(limited)
for(const turretRooms of [{'0:4':'reading'},{'0:0':'bogus'},{'3:0':'stars'}])
 assert.throws(()=>compile({...moon,turretRooms}),/furnishing/)
for(const towerShape of ['chamfer','octagon','round','square']){
 for(const stairTurret of ['inside','N','S','E','W']){
  verify(compile({...star,towerShape,stairTurret,gallery:stairTurret==='S'?'W':'S'}))
 }
}
for(const use of Object.keys(require('./campus-rooms.cjs').uses))verify(compile({...star,rooms:{3:use}}))
for(const name of ['Asterfell','Highmere','Gloamkeep','Greyhaven','VesperCourt']){
 const site=require('../examples/campuses/'+name+'.json')
 for(const {design:r} of layout(site).blocks)if(r.cluster&&r.cluster!=='none')verify(compile(r))
}
const low={...star,towerShape:'square',floors:2,rooms:{},gallery:'none'}
const short=compile(low).levels[0].core
assert.equal(short.lookouts.length,2)
assert(Number.isInteger(short.entry)&&!short.satellites.includes(short.entry))
// A wing at the end of a long straight plane must keep its opening.
const wing=star.rows.map((row,j)=>j===2?'..#######.':row)
const branch=compile({...star,rows:wing,towerShape:'square',stairTurret:'inside',gallery:'none'})
assert(!branch.levels[0].core.satellites.includes(1))
const d=compile(star),window=d.components.find(c=>c.kind==='Lookout')
// The same cached lancet can have different glazing on adjacent faces.
function lights(doc){
 return doc.components.flatMap(({kind},i)=>{
  if(kind!=='Lookout')return []
  const m=doc.surfaces[doc.plan[i][1]]
  return [m.tints[m.materials.indexOf('JewelGlass')]]
 })
}
assert(lights(d).every(c=>c==='0e439e'))
const mixed=compile({...star,turretGlass:'plain',overrides:{[window.id]:{turretGlass:'ruby'}}})
assert.deepEqual(lights(mixed).filter(Boolean),['a81b39'])
const edited=compile({...star,overrides:{[window.id]:{glazing:'open'}}})
const i=edited.components.findIndex(c=>c.id===window.id)
assert(!edited.surfaces[edited.plan[i][1]].materials.some(k=>k.endsWith('Glass')))
const recipe={version:1,kind:'campus',palette:'midnight',sweep:80,gardens:false,name:'Courtyard',links:[],
 nodes:[{id:'South',type:'spire',plan:star,at:[-18,22]}]}
const site=compile(recipe),nav=navigation(site)
for(const q of d.levels[0].core.lookouts){
 const [u,v]=q.center
 for(let t=0;t<=q.p+1;t+=.1)assert(nav.can(u-18-t*q.dx,v+22-t*q.dy,3))
}
assert.throws(()=>layout({...recipe,nodes:[...recipe.nodes,{id:'North',type:'spire',at:[-18,38],levels:3}]}),/turret/)
console.log(rooms,'rooms reachable from landing and through arches. Glazing, floor limits, layout and spacing passed')
