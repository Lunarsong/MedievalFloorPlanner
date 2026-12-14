const assert=require('node:assert/strict')
const {compile,solve,has,dirs}=require('./plan.cjs')
const {bridgeAt,bounds}=require('./bridge.cjs')
const {walk}=require('./walk.cjs')
const {families}=require('./components.cjs')
const near=(a,b)=>assert(Math.abs(a-b)<1e-5,a+' != '+b)
const gap={at:[2,1],length:4,axis:'X'}
const raw={floors:2,rows:Array(5).fill('##....##'),bridges:[gap]}
let runs=0
function check(recipe){
 const doc=compile(recipe),nav=walk(doc)
 const {levels,flights,plan}=doc
 const count=levels.reduce((s,l)=>s+l.cells.length,0)+(recipe.loft?levels.at(-1).cells.length:0)
 assert.equal(plan.filter(([,p])=>/^PlankFloor|^Chimney\d+_Floor/.test(p)).length,count-2*doc.last*flights.length)
 assert.equal(doc.components.filter(c=>c.kind==='Stair').length,flights.length*doc.last)
 assert.equal(doc.doors.length,levels[0].groups.length)
 for(const flight of flights){
  const {x,y,s}=flight,[u,v]=dirs[s]
  assert(flight.strip.every(p=>!bridgeAt(doc.recipe,...p)))
  const start={x:x*2+1-1.5*u,y:y*2+1-1.5*v,h:0}
  const end=nav.advance(start,u*5,v*5)
  near(end.h,3)
  near(nav.advance(end,-5*u,-5*v).h,0)
 }
 const flat=doc.navigation||doc
 const paved=flat.plan.filter(([,p])=>p==='Setts').map(([,p,x,y])=>x/2+','+(-y/2-1))
 assert.equal(new Set(paved).size,paved.length)
 for(const [i,b] of doc.recipe.bridges.entries()){
  const [l,t,r,h]=bounds(b),X=b.axis==='X'
  for(let x=l;x<r;x++)for(let y=t;y<h;y++){
   for(const [f,v] of levels.entries())assert.equal(has(v.rows,x,y),f>=b.floor)
   assert(paved.includes(x+','+y))
   assert(!doc.roofs.some(region=>region.level<=b.floor&&region.cells.some(([a,d])=>a===x&&d===y)))
   assert(!doc.wall.some(w=>w.x===x&&w.y===y&&w.f<b.floor))
  }
  const over=nav.spawn('over:'+i),under=nav.spawn('under:'+i)
  near(over.h,3*b.floor);near(under.h,-.30)
  assert(nav.valid(under.x,under.y,under.h))
  assert(nav.valid(over.x,over.y,over.h))
  for(const [start,dx,dy] of [[over,X?2*b.length:0,X?0:2*b.length],[under,X?0:-2*b.width,X?-2*b.width:0]]){
   const end=nav.advance(start,dx,dy)
   near(end.x,start.x+dx);near(end.y,start.y+dy);near(end.h,start.h)
  }
 }
 for(const [k,m] of Object.entries(doc.surfaces)){
  if(!/^(Bridge|Window|ArchFrame|RoundFrame|Flashing)/.test(k))continue
  for(const [i,f] of m.faces.entries()){
   const [[x,y],[u,v],[a,b]]=m.uvs[i]
   assert(Math.abs((x-u)*(y-b)-(y-v)*(x-a))>1e-12,k+' singular UV')
   const [A,B,C]=f.map(j=>m.verts[j])
   const [j,q,p]=B.map((n,i)=>n-A[i]),[d,e,g]=C.map((n,i)=>n-A[i])
   assert(Math.hypot(q*g-p*e,p*d-j*g,j*e-q*d)>1e-10,k+' degenerate face')
  }
 }
 runs++
}
for(const n of ['Lantern','Starfall','Meridian'])check(require('../examples/plans/'+n+'.json'))
for(const axis of ['X','Y'])for(const style of ['timber','stone','plain'])for(const floor of [1,2]){
 const rows=axis==='X'?Array(6).fill('##....##'):['######','######','......','......','......','......','######','######']
 const at=[2,2]
 check({rows,floors:floor+1,bridges:[{at,length:4,axis,width:2,style,floor}]})
}
check({...raw,bridges:[gap,{...gap,at:[2,3]}],bend:18})
check({...raw,rows:Array(5).fill('########'),bridges:[{...gap,at:[2,0],width:5}],bend:-18,loft:true,pitch:56})
check({rows:['##########','##########',...Array(5).fill('#........#')],floors:2,
 bridges:[{at:[1,4],length:8,axis:'X',width:2,style:'stone'}]})
for(const it of [null,{},[1],{...gap,at:[0,1]},{...gap,length:3},{...gap,length:4.5},{...gap,at:[2,5]},{...gap,width:0},{...gap,width:9},{...gap,floor:2},{...gap,axis:'Q'},{...gap,style:'arch'},{...gap,x:0}])
 assert.throws(()=>solve({...raw,bridges:[it]}),/bridge/i)
assert.throws(()=>solve({...raw,bridges:[gap,gap]}),/overlap/)
assert.throws(()=>solve({...raw,hearths:[[1,2,1,'S']]}),/chimney/)
assert.throws(()=>solve({...raw,stair:[2,1,'E']}),/stair/)
assert.throws(()=>solve({...raw,bays:[[0,2,1,'N','wall']]}),/filled square/)
assert.throws(()=>solve({...raw,bridges:[]}),/islands/)
const example={family:'starfall',rows:['###','###','###'],gables:[[1,2,'S']],bays:[[0,0,2,'S','window'],[0,1,2,'S','door'],[0,2,2,'S','window']]}
const original=compile(example)
for(const [k,v] of Object.entries(families.starfall))assert.equal(original.recipe[k],v,k)
assert(!original.plan.some(([,p])=>p==='Shutter'))
const edited=compile({...example,shutters:'open',overrides:{'Window/0/2/2/S':{windowShape:'square'},'Window/0/0/2/S':{windowShape:'round',glazing:'open'},'ArchFrame/0/1/2/S':{porch:'hood'}}})
assert.equal(edited.plan.filter(([,p])=>p==='Shutter').length,2)
const rose=edited.components.findIndex(o=>o.id==='Window/0/0/2/S')
assert(!edited.surfaces[edited.plan[rose][1]].materials.includes('HoneyGlass'))
assert(!walk(original).valid(2.193,7.253,-.3))
assert(walk(edited).valid(2.193,7.253,-.3))
assert(compile({...example,roofLift:0}).surfaces.Canopy.verts.some((p,i)=>original.surfaces.Canopy.verts[i][2]>p[2]+.35))
console.log(runs,'crossings checked, including stairs, open lanes, merged decks, paving, cuts, collisions and high spans')
