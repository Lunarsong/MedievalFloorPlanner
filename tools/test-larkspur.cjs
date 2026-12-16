const assert=require('node:assert/strict')
const {compile,solve}=require('./plan.cjs')
const {sampler}=require('./ridge-lantern.cjs')
const {layout}=require('./campus.cjs')
const {navigation}=require('./campus-walk.cjs')
const ref=require('../examples/buildings/Refectory.json')
const house=require('../examples/buildings/Larkspur.json')
const count=(doc,k)=>doc.plan.filter(([,name])=>name.startsWith(k+'@')).length

// Check the whole lantern, including the vertices shared by the rolled
// ridges. A destructive translation used to move a shared point twice.
for(const [style,cover,curve,pitch] of [['spire','royal',79,42],['copper','slate',0,30],['spire','clay',93,51]]){
 const d=compile({...ref,hallCrest:style,cover,curve,pitch})
 const m=d.surfaces.HallCrest,roof=sampler(d.surfaces.Canopy)
 const ys=d.folds.flatMap(f=>[f.start[1],f.end[1]])
 const y0=Math.min(...ys)*.375+Math.max(...ys)*.625
 assert(m&&m.materials.includes('Patina')===(style==='copper'))
 let seats=0
 for(const [x,y,z] of m.verts){
  assert(Math.hypot(x-20,y-y0)<3.65,'Point escaped the ridge seat')
  if(z<roof(x,y)){
   assert(z>roof(x,y)-.1,'Skirt penetrated the roof')
   seats++
  }
 }
 assert(seats>=32,'Skirt does not reach the roof')
}
assert(!compile({...ref,hallCrest:'classic'}).surfaces.HallCrest)
assert(!compile({...ref,gables:[]}).surfaces.HallCrest)
assert.throws(()=>solve({...house,wingFit:'unknown'}))
assert.throws(()=>solve({...ref,hallCrest:'unknown'}))
const d=compile(house)
assert.equal(count(d,'Bed'),4)
assert.equal(count(d,'Bedside'),4)
assert.equal(count(compile({...house,wingFit:'classic'}),'Bed'),2)
assert(d.plan.some(([,k])=>k.startsWith('Lancet@')&&k.includes('triplet')))
assert(!compile({...house,wingWindows:'classic'}).plan.some(([,k])=>k.includes('triplet')))
// Painting over a fitted wall frees only its own reading or sleeping bay.
const bays=house.bays.map(p=>p.join()==='1,1,4,W,wall'?[1,1,4,'W','window']:p)
assert.equal(count(compile({...house,bays}),'Bed'),3)
const blocked=house.bays.concat([[2,1,5,'W','oriel']])
assert.equal(count(compile({...house,bays:blocked}),'Bed'),3)
const nav=navigation(d)
for(const f of [0,1,2]){
 const q=[d.wells[0].at],seen=new Set()
 let west=false,east=false
 for(const [x,y] of q){
  if(x<=7)west=true
  if(x>=27)east=true
  if(west&&(f===2||east))break
  for(const next of [[x-.25,y],[x+.25,y],[x,y-.25],[x,y+.25]]){
   if(seen.has(next.join()))continue
   seen.add(next.join())
   if(nav.can(...next,f))q.push(next)
  }
 }
 assert(west&&east===(f!==2),'Wing access on '+f)
}
const link={from:'South',to:'North',type:'bridge',levels:1,arcadeStyle:'viaduct',lantern:'copper'}
const site={version:1,kind:'campus',name:'Courtyard',palette:'ivory',sweep:79,gardens:true,gardenStyle:'orchard',
 nodes:[{id:'South',at:[0,0],type:'spire',levels:2},{id:'North',at:[0,42],type:'spire',levels:2}],links:[link]}
assert.throws(()=>layout({...site,gardenStyle:'unknown'}))
assert.throws(()=>layout({...site,links:[{...link,lantern:'invalid'}]}))
const bridge=compile(site)
assert.deepEqual(bridge.plan.filter(([,k])=>k.startsWith('BridgeLight@')).map(a=>a.slice(2)),[[0,16,10,90],[0,26,10,90]])
assert(count(bridge,'Orchard')>0)
const walk=navigation(bridge)
for(let y=5;y<37;y+=.1)assert(walk.can(0,y,1),'Obstructed crossing at '+y)
const wing=compile({...site,gardens:false,links:[{...link,type:'wing',arcadeStyle:'plain',lantern:'spire'}]})
assert.equal(count(wing,'BridgeLight'),1)
assert.equal(count(wing,'Orchard'),0)
const short=compile({...site,nodes:[site.nodes[0],{...site.nodes[1],at:[0,20]}]})
assert(!count(short,'BridgeLight'))
console.log('Ridge seats, furnished wings, public aisles, orchard and viaduct lights passed')
