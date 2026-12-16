const assert=require('node:assert/strict')
const {compile}=require('./plan.cjs')
const {walk}=require('./walk.cjs')
const {layout}=require('./campus.cjs')
const ref=require('../examples/buildings/Refectory.json')
const hall=require('../examples/buildings/ConcertHall.json')
const count=(d,k)=>d.components.filter(c=>c.kind===k).length
const dining=compile(ref),assembly=compile(hall)
for(const [d,room] of [[dining,'Banquet'],[assembly,'Assembly']]){
 assert.equal(count(d,room),4)
 assert.equal(count(d,'Standards'),1)
 assert.equal(count(d,'AisleRose'),1)
 const nav=walk(d)
 for(let x=10;x<30;x+=.12)assert(nav.valid(x,20,0),'Blocked cross aisle at '+x)
 for(let y=11;y<35;y+=.13)assert(nav.valid(20,y,0),'Blocked aisle at '+y)
 for(const [,key,x,y] of d.plan.filter(t=>t[1].startsWith(room))){
  assert(!nav.valid(x+4.34,-y,0),key+' has no collision')
  assert(nav.valid(x+1.9,-y,0))
  if(room==='Assembly')assert(nav.valid(x+4.34,.7-y,0))
 }
 for(const [key,m] of Object.entries(d.surfaces))if(/^(Standards|Assembly|Banquet|AisleRose|SuspendedOrrery)/.test(key)){
  assert(m.verts.flat().every(Number.isFinite)&&m.uvs.flat(2).every(Number.isFinite),key)
  for(const f of m.faces){
   const [a,b,c]=f.map(i=>m.verts[i])
   const [x,y,z]=b.map((v,i)=>v-a[i]),[u,v,w]=c.map((v,i)=>v-a[i])
   assert(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)>1e-9,key+' collapsed triangle')
  }
 }
}
assert.equal(count(assembly,'Dais'),1)
assert.equal(count(dining,'Dais'),0)
assert.equal(count(dining,'SuspendedOrrery'),1)
const nav=walk(dining)
for(let y=3;y<=37;y+=.1)assert(nav.valid(20,y,0),'North door blocked at '+y)
const open=compile({...ref,hallUse:'open'})
for(const kind of ['Banquet','Assembly','Dais','Standards','AisleRose','SuspendedOrrery'])assert.equal(count(open,kind),0)
for(const kind of ['Chandelier','Vault','Rose'])assert.equal(count(open,kind),count(dining,kind))
assert.equal(count(compile({...ref,hallUse:'classic'}),'Dais'),1)
assert.throws(()=>compile({...hall,hallUse:'unknown'}),/arrangement/)
for(const [key,id,expected] of [['Asterfell','Refectory','dining'],['VesperCourt','ConcertHall','assembly']]){
 const q=layout(require('../examples/campuses/'+key+'.json')).blocks.find(b=>b.id===id)
 assert.equal(q.design.hallUse,expected)
}
console.log('Hall layouts, table and chair collisions, central and transverse aisles and clear north threshold passed.')
