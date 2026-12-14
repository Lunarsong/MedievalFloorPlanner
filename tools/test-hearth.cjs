const assert=require('node:assert/strict')
const {compile,dirs}=require('./plan.cjs')
const {walk}=require('./walk.cjs')
const rowan=require('../examples/plans/Rowan.json')
const house=compile(rowan)
const {stacks,turretRooms,roofs}=house
assert.equal(stacks.length,1)
assert.equal(stacks[0].fire.length,2)
assert.equal(stacks[0].passages.length,2)
assert.equal(turretRooms.length,1)
assert.deepEqual(roofs.map(q=>q.style.pitch),[39,48])
assert(house.folds.some(f=>f.type==='ridge'&&f.start[0]===f.end[0]))
assert(house.folds.some(f=>f.type==='ridge'&&f.start[1]===f.end[1]))
const alternate=compile({...rowan,roofStyles:[{at:[7,6],pitch:32,curve:9}]})
assert.deepEqual(house.surfaces.Wing1_Canopy,alternate.surfaces.Wing1_Canopy)
assert.notDeepEqual(house.surfaces.Canopy.verts,alternate.surfaces.Canopy.verts)
const nav=walk(house)
const entrance=nav.spawn()
assert(nav.advance(entrance,0,-7,false).y>16)
const up=nav.advance(entrance,0,-13)
assert.equal(up.h,3)
const down=nav.advance(up,0,13)
assert(Math.abs(down.h+.30)<1e-6)
const around=nav.advance(nav.spawn(0),0,-8)
assert(around.y>3.6)
const turret=nav.advance({x:15,y:7,h:3},5,0)
assert(turret.x>17.5&&turret.x<18.12)
assert.equal(nav.spawn(1).h,3)
assert.equal(nav.spawn(0).h,0)
const plain={rows:Array(6).fill('######'),floors:3,bow:44,wonk:55,loft:true}
let count=0
for(const side in dirs)for(const floors of [[0],[1],[2],[0,2],[0,1,2]]){
 const [a,b]={N:[3,0],S:[3,5],W:[0,3],E:[5,3]}[side]
 const d=compile({...plain,hearths:floors.map(f=>[f,a,b,side])})
 const [s]=d.stacks
 assert.deepEqual(s.passages.map(h=>h.floor),floors)
 assert.equal(d.plan.filter(p=>/^Chimney1_Floor/.test(p[1])).length,4)
 assert.equal(d.plan.filter(p=>p[1]==='PlankFloor').length,36*4-6-4)
 assert.equal(d.plan.filter(p=>/^Chimney1_Breast/.test(p[1])).length,3)
 assert(d.stairs.strip.every(p=>p[0]!==a||p[1]!==b))
 const [x,y,X,Y]=s.bounds
 for(const m of Object.values(d.surfaces)){
  for(const [i,tri] of m.faces.entries()){
   const [a,b,c]=tri.map(k=>m.verts[k])
   const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i])
   const [[j,k],[l,t],[o,p]]=m.uvs[i]
   assert(Math.abs((j-l)*(k-p)-(j-o)*(k-t))>1e-11)
   assert(Math.hypot(u[0]*v[1]-u[1]*v[0],u[0]*v[2]-u[2]*v[0],u[1]*v[2]-u[2]*v[1])>1e-10)
   if(m.materials[i]!=='Slates')continue
   const r=(a[0]+b[0]+c[0])/3,q=(a[1]+b[1]+c[1])/3
   assert(r<=x||r>=X||q<=y||q>=Y)
  }
 }
 count++
}
const multi=compile({...plain,hearths:[[0,0,2,'W'],[2,0,2,'W'],[1,5,2,'E']]})
assert.equal(multi.stacks.length,2)
for(const change of [
 {hearths:[[0,3,7,'S']]},{hearths:[[0,3,1,'N'],[0,3,1,'N']]},
 {hearths:[[1,3,1,'S'],[0,3,1,'N']]},{hearths:[[2,2,1,'W']]},
 {hearths:[[0,6,6,'S']]},{hearths:[[0,6,4,'S']]},
 {roofStyles:[{at:[0,0],pitch:39}]},{roofStyles:[{at:[6,6],pitch:80}]},
 {roofStyles:[{at:[6,6],pitch:40},{at:[7,5],bow:30}]},
 {turrets:[[6,6,'S']]},{turrets:[[4,7,'S']]},{turrets:[[7,3,'E'],[7,3,'E']]}
])assert.throws(()=>compile({...rowan,...change}),JSON.stringify(change))
console.log(count,'chimney layouts, multiple stacks, cross-gables, roof overrides, turret, walking and rejection checks passed')
