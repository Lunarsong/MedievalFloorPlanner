const assert=require('node:assert/strict')
const {compile}=require('./plan.cjs')
const {layout,siteFromPlots}=require('./campus.cjs')
const {plots}=require('./plots.cjs')
const {navigation}=require('./campus-walk.cjs')
const fantasy=require('../examples/campuses/Gloamkeep.json')
const historic=require('../examples/campuses/Greyhaven.json')
const gate=require('../examples/buildings/Gate.json')
const keep=require('../examples/buildings/Keep.json')
const count=(d,k)=>d.components.filter(c=>c.kind===k).length
for(const [site,ids] of [[fantasy,['Gate','Keep','Beacon','Emberhall']],[historic,['OakHall']]]){
 const {blocks}=layout(site)
 for(const id of ids){
  const {design}=blocks.find(b=>b.id===id)
  assert.deepEqual(JSON.parse(JSON.stringify(design)),require('../examples/buildings/'+id+'.json'),id)
  if(design.type==='hall')assert(count(compile(design),'Banquet')>0)
 }
 const entry=site.nodes.find(n=>n.id==='Gate'),[x,y]=entry.at
 const d=compile({...site,nodes:[entry],links:[],gardens:false}),nav=navigation(d)
 assert.equal(count(d,'GateDrum'),2)
 assert.equal(count(d,'Foregate'),1)
 // Test the actual mesh slice from the causeway into the inner court.
 for(const dx of [-1.5,0,1.5])for(let i=-200;i<=90;i++)
  assert(nav.can(x+dx,y+i/10),site.name+' passage obstructed at '+[dx,i/10])
 for(const [,key,,v] of d.plan.filter(t=>t[1].startsWith('GateDrum@'))){
  for(const [,u,z] of d.surfaces[key].verts)if(z>=0&&z<10)
   assert(v+u<y-6+.44,key+' penetrates the room')
 }
}
const plain=compile({...gate,fortified:false})
assert.equal(count(plain,'GateDrum'),0)
assert.equal(count(plain,'Gatefront'),1)
const custom=compile({...gate,bays:[[1,5,12,'S','window']]})
for(const kind of ['GateDrum','Foregate'])assert.equal(count(custom,kind),0)
const sizes=['slit','lancet','great'].map(towerWindows=>{
 const d=compile({...gate,towerWindows})
 return d.plan.filter(t=>t[1].startsWith('Gate@')).reduce((n,t)=>n+d.surfaces[t[1]].faces.length,0)
})
assert.equal(new Set(sizes).size,3,'Gate windows should change the wall openings')
// A wider gatehouse still only has nine metres of clear upper wall
// between drums. Preserve a stone mullion even with Great lights.
const wide=compile({...gate,towerWindows:'great',rows:gate.rows.map(row=>row.replace('.##########.','############'))})
const [,front]=wide.plan.find(([layer,key,,,,turn])=>layer==='Floor1'&&key.startsWith('Gate@')&&turn===0)
const m=wide.surfaces[front],glass=m.faces.filter((f,i)=>m.materials[i]==='AmberGlass')
assert(glass.length&&glass.every(f=>f.every(i=>Math.abs(m.verts[i][0])>.3&&Math.abs(m.verts[i][0])<4.3)))
const stronghold=compile(keep),edited=compile({...keep,bays:[[1,2,11,'S','window']]})
assert.equal(count(stronghold,'CornerPier'),keep.floors*4)
assert.equal(count(stronghold,'Bartizan'),4)
assert.equal(count(edited,'CornerPier'),keep.floors*3)
assert.equal(count(edited,'Bartizan'),3)
// The keep roof follows the top rectangle. The square stair core can
// stay in its original position when the plan grows along one axis.
const {keepRoof,...openKeep}=keep
assert.equal(keepRoof,'lantern')
assert.deepEqual(compile(openKeep).plan,compile({...openKeep,keepRoof:'classic'}).plan)
assert.throws(()=>compile({...keep,keepRoof:'stepped'}),/keep roof/)
assert.throws(()=>layout({...historic,nodes:historic.nodes.map(n=>n.id==='Keep'?{...n,style:{keepRoof:null}}:n)}),/keep roof/)
const historicKeep=layout(historic).blocks.find(b=>b.id==='Keep').design
assert.equal(historicKeep.keepRoof,'paired')
assert.equal(count(compile(historicKeep),'Pavilion'),1)
const roomPlan=d=>d.plan.filter(p=>p[0]!=='Roof')
assert.deepEqual(roomPlan(compile(openKeep)),roomPlan(stronghold))
const {repeats}=require('./campus-uv.cjs')
const basePlan={...keep,ports:[],abutments:[]}
const distance=(p,q)=>Math.hypot(...p.map((v,i)=>v-q[i]))
for(const [width,depth] of [[9,9],[16,11],[10,21]])for(const keepRoof of ['lantern','paired']){
 const rows=Array(depth).fill('#'.repeat(width))
 const d=compile({...basePlan,rows,keepRoof,curve:depth===9?100:0,pitch:depth===9?28:60,cover:'slate',fortified:depth!==21})
 assert.equal(count(d,'Pavilion'),1)
 assert.equal(count(d,'Belfry'),keepRoof==='lantern'?1:0)
 const [,name,x,y,z,a]=d.plan.find(([,k])=>k.startsWith('Pavilion@'))
 assert.deepEqual([x,y,z,a],[width,-depth,30,depth>width?90:0])
 const m=d.surfaces[name]
 assert(m.verts.every(([u,v,h])=>Math.abs(u)<Math.max(width,depth)&&Math.abs(v)<Math.min(width,depth)&&h>=0))
 assert(m.materials.includes('Slates'))
 for(const [layer,key] of d.plan){
  if(layer!=='Roof'||!/^(Pavilion|Belfry|Bartizan)@/.test(key))continue
  const mesh=d.surfaces[key]
  assert(mesh.uvs.flat(2).every(Number.isFinite),key)
  for(const [i,f] of mesh.faces.entries()){
   const p=f.map(j=>mesh.verts[j])
   const [u,v,w]=p[1].map((a,j)=>a-p[0][j]),[l,t,h]=p[2].map((a,j)=>a-p[0][j])
   assert(Math.hypot(v*h-w*t,w*l-u*h,u*t-v*l)>1e-10,key+' degenerate face '+i)
   if(mesh.materials[i]!=='Slates')continue
   const uv=mesh.uvs[i]
   for(let j=0;j<3;j++){
    const k=(j+1)%3
    assert(Math.abs(distance(p[j],p[k])-repeats.Slates*distance(uv[j],uv[k]))<1e-6,key+' stretched slate '+i)
   }
  }
 }
}
for(const rows of [Array(10).fill('########'),['.#########',...Array(9).fill('##########')]])
 assert.equal(count(compile({...basePlan,rows}),'Pavilion'),0)
// The two underlying plans clear one another, the projecting drum doesn't.
const entry=fantasy.nodes.find(n=>n.id==='Gate')
const lower={id:'Lower',at:[-4,-46],type:'drum',levels:3}
const tight={...fantasy,nodes:[entry,lower],links:[]}
assert.throws(()=>layout(tight),/east drum is too close to Lower/)
layout({...tight,nodes:[{...entry,plan:{...entry.plan,fortified:false}},lower]})
const south={...tight,nodes:[entry,{...lower,at:[-12,-46]}],links:[{type:'path',from:'Gate',to:'Lower'}]}
assert.equal(count(compile(south),'GateDrum'),0)
// The automatic handoff should account for both flanks without moving
// the painted cells or requiring a failed trip through Layout first.
const pair=plots({...gate,ports:[],abutments:[],rows:Array.from({length:20},(_,i)=>
 i>=2&&i<8||i>=10&&i<16?'.......######.......':'....................')})
const before=pair.buildings.map(d=>d.recipe.rows.slice())
const {site,adjusted}=siteFromPlots(pair.buildings)
assert(adjusted)
assert.deepEqual(site.nodes.map(n=>n.at),[[0,0],[0,-18]])
assert.deepEqual(site.nodes.map(n=>n.plan.rows),before)
assert.equal(layout(site).projections.length,4)
// A second pair of tables just fits this short hall. Leave room for
// the model above the dais or hanging in front of the north threshold.
const hall=require('../examples/buildings/Emberhall.json')
const short={...hall,storeyHeight:10,abutments:[],gables:[],rows:hall.rows.map((r,i)=>i===3?hall.rows[0]:r)}
const seated=compile({...short,ports:[]}),open=compile(short)
const [,,,north]=open.plan.find(t=>t[1].startsWith('SuspendedOrrery'))
for(const [,,x,y] of open.plan.filter(t=>t[1].startsWith('Chandelier'))){
 assert(north-y>2.4,'Orrery chain crosses the candle ring at '+[x,y])
}
const [,base,,station]=seated.plan.find(t=>t[1]==='Dais')
const peak=Math.max(...seated.surfaces[base].verts.map(v=>v[2]))
for(const [,key,,y] of seated.plan)if(key.startsWith('Chandelier')&&Math.abs(y-station)<4.72)
 assert(seated.surfaces[key].verts.every(v=>v[2]>peak+.15),'Pendant enters the instrument')
console.log('Castle courts, fortified gate clearances, window rules, keep corners, fitted roofs and hall lighting passed.')
