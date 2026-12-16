const assert=require('node:assert/strict')
const {compile}=require('./plan.cjs')
const {navigation}=require('./campus-walk.cjs')
const {move}=require('./campus-edit.cjs')
const {replaceDesign}=require('./campus.cjs')
const {toPlan}=require('./masonry.cjs')
const r={version:1,kind:'campus',name:'Court',palette:'ivory',sweep:72,gardens:false,approach:0,
 nodes:[{id:'Gate',at:[0,0],levels:2,type:'gate'},{id:'Books',at:[0,40],levels:2,type:'spire'}],links:[]}
const legacy=compile(r)
assert(!legacy.court&&!Object.hasOwn(legacy.recipe,'courtStyle'))
assert.deepEqual(legacy.plan,compile({...r,courtStyle:'classic'}).plan)
assert.throws(()=>compile({...r,courtStyle:'lawn'}),/courtyard/)
for(const style of ['orrery','parterre','parade']){
 const recipe={...r,courtStyle:style},d=compile(recipe)
 const nav=navigation(d),{parts,start,x,length}=d.court
 assert.equal(start,6)
 assert.equal(length,23)
 assert.equal(parts.some(p=>p.kind==='Sphere'),style==='orrery')
 assert(parts.some(p=>p.kind===(style==='parade'?'Light':'Knot')))
 assert.equal(d.plan.filter(([,k])=>k.startsWith('Court')).length,parts.length)
 for(const {kind,at:[u,v],half} of parts){
  if(kind==='Walk')continue
  // Check the front edge facing the path, including a rotated planter.
  const edge=kind==='Sphere'?2.71:kind==='Light'?.324:2.22
  assert(!nav.can(u-Math.sign(u)*edge,v),kind+' missing collision')
  assert(Math.abs(u)-half[0]>5)
 }
 for(let y=start-2;y<=start+length;y+=.1){
  for(const x1 of [x-1,x,x+1])assert(nav.can(x1,y),'Entrance blocked at '+[x1,y])
 }
 const again=compile(JSON.parse(JSON.stringify(d.recipe)))
 assert.deepEqual(again.plan,d.plan)
 assert.deepEqual(again.court,d.court)
}
const site={...r,courtStyle:'orrery'}
assert.equal(compile(move(site,'Books',[0,32])).court.length,15)
assert(!compile(move(site,'Books',[0,24])).court)
assert.equal(compile(move(site,'Books',[0,100])).court.length,66)
for(const type of ['path','bridge']){
 const d=compile({...site,links:[{from:'Gate',to:'Books',type,levels:1}]})
 assert(!d.court)
 assert.equal(d.stats.connections,1)
}
// Preserve the requested style when a painted opening replaces the north arch.
const plan=toPlan({type:'gate'})
const row=plan.rows.findIndex(row=>row.includes('#'))
const edited=replaceDesign(site,'Gate',{...plan,bays:[[0,plan.rows[row].indexOf('#')+2,row,'N','window']]})
assert(!compile(edited).court)
assert.equal(compile(replaceDesign(edited,'Gate',plan)).court.length,23)
console.log('Gate court clearance, plan overrides, collisions, linked exits and round trips passed.')
