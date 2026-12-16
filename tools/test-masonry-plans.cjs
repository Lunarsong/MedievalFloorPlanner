// Exercise the shared grid rules independently of both editors.
const assert=require('node:assert/strict')
const {compile,solve}=require('./plan.cjs')
const {types,toPlan}=require('./masonry.cjs')
const {layout,replaceDesign}=require('./campus.cjs')
const vesper=require('../examples/plans/Vesper.json')
const asterfell=require('../examples/campuses/Asterfell.json')
const frame=r=>compile(r).roofs[0].profile.frames.filter(t=>t.side==='S')
function paint(r,x,y,value='#'){
 const rows=r.rows.slice()
 rows[y]=rows[y].slice(0,x)+value+rows[y].slice(x+1)
 return {...r,rows}
}
for(const type of types){
 const seed=toPlan({type})
 const old=compile({version:1,kind:'building',type})
 const grid=compile(seed)
 assert.deepEqual(old.recipe,grid.recipe)
 const first=grid.cells[0],x=first[0]-1,y=first[1]+1
 const edit=paint(seed,x,y)
 const added=compile(edit)
 assert.equal(added.cells.length,grid.cells.length+1)
 assert(added.wall.some(e=>e.x===x&&e.y===y&&e.side==='W'))
 assert.equal(added.outline,grid.outline)
 assert.deepEqual(added.wells,grid.wells)
 assert.deepEqual(added.rooms,grid.rooms)
 assert.equal(added.flights.length,0)
 if(grid.wells.length){
  assert.equal(added.plan.filter(p=>p[1].startsWith('WingFlags@')).length,seed.floors)
  for(const c of grid.components.filter(c=>['Landing','Stair','Bookcase','Desk','Globe','Bed'].includes(c.kind)))
   assert(added.components.some(t=>t.id===c.id),c.id)
 }
 assert.equal(added.plan.length,new Set(added.components.map(c=>c.id)).size)
 for(const roof of added.roofs)assert(roof.profile||roof.crowned)
 const cut=compile(paint(seed,...first,'.'))
 assert.equal(cut.cells.length,grid.cells.length-1)
 assert.equal(cut.outline,['square','grid'].includes(grid.outline)?'grid':grid.outline)
 const authored=compile({...seed,bays:[[0,...first,'W','oriel']]})
 assert(authored.components.some(c=>c.kind==='Oriel'))
 assert.equal(authored.outline,grid.outline)
 assert.deepEqual(authored.rooms,grid.rooms)
 console.log(type,'grid extension, subtraction, local oriel and stairs passed')
}
for(const id of ['Refectory','Zenith','Archives','Astrology','Dawngate','Warden','Larkspur']){
 const seed=layout(asterfell).blocks.find(b=>b.id===id).design
 assert.deepEqual(seed,require('../examples/buildings/'+id+'.json'))
 const r=replaceDesign(asterfell,id,seed)
 assert.deepEqual(layout(r).blocks.find(b=>b.id===id).design,seed)
}
const hall=require('../examples/buildings/ConcertHall.json')
const south=frame(hall)
assert.equal(south.length,3)
assert(south[0].emblem&&!south[0].columns.includes(12))
assert(south[0].columns.length<=6&&south[0].width>.5)
assert.deepEqual(south.at(-1).columns,[12])
for(const pitch of [28,47,60])for(const span of [8,12,18,24,36,46]){
 const n=span/2,rows=Array.from({length:n},()=>'#'.repeat(n))
 const r={rows,pitch,gables:[[0,n-1,'S'],[0,0,'N']],curve:82,relative:true}
 const tiers=frame(r)
 if(span>=24)assert(tiers.length)
 for(const [i,t] of tiers.entries()){
  assert.equal(t.span,span)
  assert(t.top>t.base&&t.top-t.base<5.51)
  if(i)assert.equal(tiers[i-1].top,t.base)
  assert(t.columns.every((u,j)=>u>0&&u<span&&(!j||u-t.columns[j-1]>2)))
 }
}
for(const storeyHeight of [3,4,5,6])for(const loft of [false,true]){
 const {turretRooms:[{rails}]}=compile({...vesper,storeyHeight,loft})
 assert.equal(rails[0],2.06)
 for(let i=1;i<rails.length;i++)assert(rails[i]-rails[i-1]<=1.67+1e-6)
 if(storeyHeight>=5&&loft)assert(rails.length>=4)
}
const edited=frame({...hall,overrides:{'Verge/1/4/2':{postWidth:18}}})
assert(edited[0].width<south[0].width)
assert.throws(()=>solve({...hall,floors:2}),/single storey/)
assert.throws(()=>solve({...hall,hearths:[[0,15,9,'E']]}),/linked/)
console.log('Building handoff, large gable tiers, turret tiers and local width passed.')

// The taller paint brush retains a stepped top both in JSON and on site.
const tall={...toPlan({type:'spire',floors:12}),rows:[
 '..........','..........','..######..','..######..','..######..',
 '..######..','..######..','..######..','..AABB99..','..........'
]}
const high=compile(tall)
assert.deepEqual(high.levels.map(l=>l.cells.length),[42,42,42,42,42,42,42,42,42,40,38,36])
assert.deepEqual(high.roofs.map(t=>t.level).sort((a,b)=>a-b),[9,10,11,12])
assert.equal(high.flights.length,0)
assert.equal(high.wells.length,1)
assert.equal(high.rooms.length,12)
assert.equal(high.outline,'octagon')
assert.equal(high.last,11)
assert(high.roofs.find(t=>t.level===12).crowned)
assert.throws(()=>solve({...tall,floors:10}),/taller/)
console.log('Twelve storeys and independently painted 9, 10 and 11 storey wings passed.')

const {navigation}=require('./campus-walk.cjs'),{walk}=require('./walk.cjs')
const tower=walk(compile(require('../examples/buildings/Zenith.json')))
for(const floor of [0,2]){
 const p=tower.spawn('deck:'+floor)
 assert(Math.abs(tower.advance(p,.2,0).x-p.x-.2)<1e-8)
}
const plan={rows:Array(6).fill('######'),storeyHeight:5,floors:2}
const nav=navigation(compile({...asterfell,nodes:[
 {type:'plan',id:'West',plan,at:[0,0]},{type:'spire',id:'East',levels:2,at:[28,0]}],
 links:[{from:'West',to:'East',type:'bridge',levels:1}]}))
const p={x:5,y:0,z:5,f:1}
for(const sign of [1,-1])for(let i=0;i<360;i++){
 assert(nav.can(p.x,0,1))
 assert(nav.move(p,p.x+sign*.05,0))
}
assert(!nav.can(7,4,1))
console.log('Standalone tower walk and two-way timber to stone crossing passed.')

// Side edits consume only the affected frontage. Check that the real
// opening and the collision aperture stay centred on the same axis.
const countKind=(d,k)=>d.components.filter(c=>c.kind===k).length
for(const storeyHeight of [11.5,13.2,16.6]){
 const d=compile({...hall,storeyHeight,bays:[[0,4,17,'S','oriel']]})
 const row=d.plan.find(p=>p[1].startsWith('Rose@'))
 assert.equal(countKind(d,'Oriel'),1)
 assert.equal(countKind(d,'Rose'),1)
 assert.equal(countKind(d,'Chandelier'),countKind(d,'Assembly'))
 assert(countKind(d,'Buttress')>=4)
 assert.deepEqual(d.doors.find(e=>e.side==='S').center,row.slice(2,4))
 const nav=walk(d)
 const a={...nav.spawn('entry'),x:20,y:37,h:0}
 const b=nav.advance(a,0,-2)
 assert(Math.abs(b.y-35)<.01)
 const c=nav.advance({...a,x:22.4},0,-2)
 assert(c.y>36)
 for(const [name,m] of Object.entries(d.surfaces)){
  assert(m.verts.every(p=>p.every(Number.isFinite))&&m.uvs.every(t=>t.every(a=>a.every(Number.isFinite))),name)
 }
}
const wing=compile(paint(hall,16,5))
assert.equal(countKind(wing,'Assembly'),4)
assert.equal(countKind(compile({...hall,hallUse:'classic'}),'Banquet'),4)
assert.equal(countKind(wing,'Rose'),1)
assert.equal(countKind(compile({...hall,storeyHeight:11}),'Rose'),0)
for(const w of [6,7,12,16,21]){
 const r=toPlan({type:'hall'})
 r.rows=Array(18).fill('#'.repeat(w))
 r.gables=[[2,17,'S'],[2,0,'N']]
 const d=compile(r)
 assert.equal(countKind(d,'Rose'),1)
 assert.equal(d.plan.find(p=>p[1].startsWith('Rose@'))[2],w)
}
for(const storeyHeight of [4,5,6]){
 const grid=(type,w,d)=>compile({...toPlan({type,floors:2}),rows:Array(d).fill('#'.repeat(w)),storeyHeight})
 const gate=grid('gate',9,7)
 assert.equal(countKind(gate,'Barbican'),1)
 assert.equal(countKind(gate,'Gate'),8)
 const keep=grid('keep',13,9)
 assert.equal(countKind(keep,'Bartizan'),4)
 assert.equal(countKind(keep,'Keep'),8)
 const l=compile(paint(keep.recipe,0,0,'.'))
 assert.equal(countKind(l,'Bartizan'),3)
}
console.log('Seated great hall entrances, walk clearance, retained furniture, gatehouses and keep corners passed.')

// Use the actual wall slices. A deck on either side is insufficient if
// the radial return, jamb or a bookcase blocks the mouth of the wing.
for(const [id,col,limit,top] of [['Belfry',0,5,3],['Beacon',14,26,2]]){
 const recipe=require('../examples/buildings/'+id+'.json')
 const d=compile(recipe),next=compile(paint(recipe,col,5,'1'))
 assert.deepEqual(next.wells,d.wells)
 assert.deepEqual(next.rooms,d.rooms)
 assert.equal(next.outline,'octagon')
 const nav=navigation(next)
 const queue=[next.wells[0].at],seen=new Set()
 let reached=false
 for(const [x,y] of queue){
  if(col?x>limit:x<limit){
   assert(!nav.can(x,y,top))
   reached=true
   break
  }
  for(const [u,v] of [[x-.25,y],[x+.25,y],[x,y-.25],[x,y+.25]]){
   const key=u+','+v
   if(seen.has(key))continue
   seen.add(key)
   if(nav.can(u,v,1))queue.push([u,v])
  }
 }
 assert(reached,id+' wing is inaccessible from the stairs')
 console.log(id,'wing, stair access and upper setback passed.')
}

// Replacing the south-east tower entrance with a window must move the
// automatic entrance to another face, without moving the stair or the room.
for(const type of ['spire','drum']){
 const seed=toPlan({type})
 const fresh=compile(seed),changed=compile({...seed,bays:[[0,7,7,'E','window']]})
 const entry=d=>d.plan.filter(([layer,name])=>layer==='Floor0'&&/^(Bay|Mural)@6,true,/.test(name))
 assert.equal(entry(changed).length,1)
 assert.notEqual(entry(changed)[0][5],entry(fresh)[0][5])
 assert.deepEqual(fresh.wells,changed.wells)
}
console.log('Automatic tower entrances move clear of painted bays.')
