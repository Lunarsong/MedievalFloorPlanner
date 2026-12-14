// Validate wall planes, cut-through stairs, entrances and clipped wings.
const assert=require('node:assert/strict')
const {toPlan}=require('./masonry.cjs')
const {compile}=require('./plan.cjs')
const {layout,replaceDesign}=require('./campus.cjs')
const {world,local}=require('./campus-stair.cjs')
const {navigation}=require('./campus-walk.cjs')
const {follow,run}=require('./test-stairs.cjs')
const {facets}=require('./tower-fit.cjs')
const {options}=require('./tower-profile.cjs')
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
const shapes={square:4,chamfer:8,round:12,octagon:8}
const seed=toPlan({type:'spire',floors:3})
for(const [towerShape,N] of Object.entries(shapes)){
 for(const [j,stairTurret] of Object.keys(options.stairTurret).entries()){
  const type=['spire','dome','crown','drum','spire'][j],towerWindows=j===2?'slit':j===3?'lancet':'great'
  const r={...seed,type,towerShape,towerWindows,buttresses:'pinnacle',stairTurret}
  const d=compile(r),s=d.wells[0],core=d.levels[0].core,nav=navigation(d)
  assert.equal(core.N,N)
  assert.equal(d.rooms.length,r.floors)
  assert.equal(d.decks.length,j?6:3)
  assert.equal(d.decks[0].polygon.length,N)
  assert.equal(d.components.length,new Set(d.components.map(c=>c.id)).size)
  for(const b of facets(core)){
   const a=core.polygon[b.i],c=core.polygon[(b.i+N-1)%N]
   assert(Math.abs(dist(a,c)-b.h*2)<1e-6)
   assert(Math.abs(b.d-a[0]*b.v[0]-a[1]*b.v[1])<1e-6)
  }
  assert(d.plan.some(([,k])=>k.startsWith('Cap@'+type+','+towerShape+',')))
  assert(d.plan.some(([,k])=>k.startsWith('Buttress@')))
  const p={x:s.at[0],y:s.at[1],f:0,z:0}
  for(const dir of [1,1,-1,-1]){
   const f=p.f
   follow(nav,p,nav.route(s,f,dir))
   assert.equal(p.f,f+dir)
  }
  if(j){
   const v=[.35,s.y1+.26]
   assert(dist(v,local(s,...world(s,...v)))<1e-6)
   assert.equal(d.plan.filter(([,k])=>k.startsWith('Transept@')).length,3)
   assert.throws(()=>compile({...r,ports:[s.turret.face*4/N+'-1']}),/free tower face/)
  }
  const w=structuredClone(r),side=stairTurret==='W'?8:1
  w.rows[4]=w.rows[4].slice(0,side)+'2'+w.rows[4].slice(side+1)
  const wing=compile(w)
  assert.deepEqual(wing.decks[0].polygon,d.decks[0].polygon)
  assert.deepEqual(wing.wells,d.wells)
  assert.deepEqual(wing.rooms,d.rooms)
  assert.equal(wing.plan.filter(([,k])=>k.startsWith('WingFlags@')).length,2)
 }
 console.log(towerShape,'all stair positions, returns and painted setbacks passed')
}
for(const [name,ids] of Object.entries({Asterfell:['Sentinel','Archives'],Gloamkeep:['Northwatch','West','Beacon']})){
 const r=require('../examples/campuses/'+name+'.json')
 for(const id of ids){
  const b=layout(r).blocks.find(b=>b.id===id)
  const changed={...b.design,towerWindows:'lancet',buttresses:'plain'}
  const next=layout(replaceDesign(r,id,changed)).blocks.find(b=>b.id===id)
  assert.deepEqual(next.design,changed)
  assert.deepEqual(next.extent,b.extent)
 }
}
for(const name of ['Sentinel','Westwatch','Northwatch']){
 const plan=require('../examples/buildings/'+name+'.json')
 assert.deepEqual(plan.ports,[])
 run({version:1,kind:'campus',palette:plan.stone,sweep:plan.curve,gardens:false,name,
  nodes:[{type:plan.type,plan,at:[0,0],id:name}],links:[]})
}
const castle=require('../examples/campuses/Gloamkeep.json')
const west=layout(castle).blocks.find(b=>b.id==='West').design
const shifted=compile(replaceDesign(castle,'West',{...west,stairTurret:'S'}))
assert.deepEqual(shifted.gate,castle.nodes.find(b=>b.type==='gate').at)
const path=navigation(shifted)
for(let y=shifted.lo[1]-35;y<shifted.gate[1];y+=.25)assert(path.can(shifted.gate[0],y))
console.log('Academy and castle tower edits and gate access retained in layout')
