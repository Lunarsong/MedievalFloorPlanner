const assert=require('node:assert/strict')
const {compile,solve}=require('./plan.cjs')
const {toPlan}=require('./masonry.cjs')
const {layout}=require('./campus.cjs')
const {navigation}=require('./campus-walk.cjs')
const {walk}=require('./walk.cjs')
const gate=require('../examples/buildings/Dawngate.json')
const site=require('../examples/campuses/Asterfell.json')
const front=d=>d.plan.find(([,k])=>k.startsWith('Gatefront@'))
assert.throws(()=>solve({...gate,gateFront:'unknown'}),/gate front/)
assert.throws(()=>solve({...gate,gateCourt:'unfitted'}),/forecourt/)
const old=toPlan({type:'gate',portal:'carved'})
assert(!Object.hasOwn(old,'gateFront'))
assert.equal(front(compile(old))[1],'Gatefront@12,5')

for(const [w,b,H,stone] of [[6,6,5,'ashlar'],[8,6,5,'ivory'],[7,6,4.5,'garnet'],[12,9,6,'frost'],[9,12,5.5,'midnight']]){
 const r={...gate,rows:Array(b).fill('#'.repeat(w)),ports:[],abutments:[],storeyHeight:H,stone}
 const d=compile(r)
 const [,key,x,y]=front(d)
 assert.equal(key,'Gatefront@'+[2*w,H,'lantern'])
 assert.deepEqual([x,y],[w,-2*b])
 const m=d.surfaces[key]
 assert(m.materials.includes('Honey')&&m.uvs.flat(2).every(Number.isFinite))
 // The decorative arch must leave a four-metre-wide opening, even
 // where the taller procession vault narrows to the actual doorway.
 for(const tri of m.faces){
  const p=tri.map(i=>m.verts[i])
  assert(p.every(v=>v[2]>2.3)||p.every(v=>v[0]>2)||p.every(v=>v[0]<-2),'Obstructed portal')
 }
 const nav=walk(d),p=nav.spawn('approach')
 assert.equal(p.y,2*b+15)
 // Odd gate widths can leave a missing two-metre strip between
 // two independently paved walks. Sample the approach at the landing.
 const row=d.plan.filter(([layer,,,y])=>layer==='Street'&&y===-2*b-14)
 for(let x=2*Math.floor((w-6)/2);x<=w+6;x+=2)assert(row.some(q=>q[2]===x),'Paving at '+x)
 const west=nav.spawn('gatewalk')
 assert.equal(west.x,w-d.gateApron.beacon)
 const end=nav.advance(west,0,-12)
 assert(end.y>2*b+3&&end.y<2*b+6,'Walk to the lantern drum')
 const post={...west,x:west.x+1.815,y:2*b+15.96}
 assert(nav.advance(post,0,-3).y>2*b+15.46,'Stop at the column')
 const along=nav.advance({...west,y:2*b+13.65},w-west.x,0)
 assert(Math.abs(along.x-w)<.001,'Step from the arcade into the procession')
 assert(Math.abs(nav.advance(p,0,-18).y-(2*b-3))<.001)
 for(const s of [-1,1])assert(nav.advance({...p,x:p.x+3.5*s},0,-18).y>2*b+5)
 // No masonry or flags descending into the upper floor from the roof.
 const roof=d.plan.find(([,k])=>k.startsWith('Barbican@'))
 assert(d.surfaces[roof[1]].verts.every(v=>v[2]>-.7))
}
for(const change of [
 {portal:'plain'},{fortified:true},{ports:['0-used','0-0']},{storeyHeight:4},
 {bays:[[1,4,7,'S','window']]},{bays:[[0,3,7,'S','window']]},{gables:[[2,7,'S']]},
 {rows:gate.rows.map((row,i)=>i===2?row.replace('#','.'):row)}
]){
 const d=compile({...gate,...change})
 assert(!front(d)&&!d.gateApron,JSON.stringify(change))
 assert(!d.plan.some(([,key])=>key.startsWith('Court')))
}
const node=site.nodes.find(n=>n.id==='Dawngate')
const adjacent={id:'Study',type:'spire',at:[-14,-68],levels:3}
const close={...site,nodes:[node,adjacent],links:[]}
assert.throws(()=>layout(close),/lantern gate is too close to Study/)
const connected=layout({...close,links:[{from:node.id,to:adjacent.id,type:'arcade'}]})
assert(!connected.projections.some(o=>o.id.includes('lantern gate')))
const study={...site,nodes:[node],links:[],gardens:false}
const projected=compile(study)
assert(projected.lo[1]<=-76,'Both beacons stand on the site')
const nav=navigation(projected)
for(const [style,count] of [['classic',0],['beacons',2],['cloister',6]]){
 const doc=compile({...gate,gateCourt:style})
 assert.equal(doc.plan.filter(([,key])=>key.startsWith('CourtVault@')).length,count)
 assert.equal(doc.plan.filter(([,key])=>key.startsWith('CourtBeacon@')).length,count?2:0)
 assert.equal(doc.plan.filter(([,key])=>key.startsWith('CourtRoof@')).length,count===6?2:0)
 assert.equal(doc.gateApron.half[0]>4,count!==0)
}
for(const [,key,x,y] of projected.plan)if(key.startsWith('CourtBeacon@')){
 for(let t=0;t<8;t+=.2)assert(nav.can(x,y+t),'Campus arcade at '+t)
 assert(!nav.can(x+1.815,y+1.815),'Solid gallery pier in Layout')
}
for(let y=-73;y<-47;y+=.2)assert(nav.can(-14,y),'Approach blocked at '+y)
assert(!nav.can(-10.5,-63.2))
const local=compile(gate)
const side=local.plan.find(([layer,k,,,,angle])=>layer==='Floor1'&&k.includes(',abut@')&&angle===270)
assert(side)
const wall=local.surfaces[side[1]]
// No upper glass behind the roof of the west arcade.
assert(wall.materials.some(m=>m.includes('Glass')))
for(const [i,mat] of wall.materials.entries())if(mat.includes('Glass'))
 assert(wall.faces[i].every(j=>Math.abs(wall.verts[j][0])>4))
console.log('Lantern gate fits, walks, crossing reveals, manual bays and projection checks passed.')
