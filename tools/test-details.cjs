// Run on the compiled geometry, including reusable, projected and curved parts.
const assert=require('node:assert/strict')
const {compile,solve,dirs}=require('./plan.cjs')
const {walk}=require('./walk.cjs')
const {path}=require('./bend.cjs')
const local=require('../models/local-meshes.json')
const sliders=require('../examples/RowanBend.json')
const acorn=require('../examples/plans/Acorn.json')
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' != '+b)
const bent=compile(sliders),chart=path(bent)
const origin=bent.plan.find(p=>p[1]==='Wing1_Verge').slice(2,5)
const upright=bent.surfaces.Wing1_Verge.verts.map(p=>chart.map(p.map((v,j)=>v+origin[j]),true))
for(const x of [9-.075,9+.075])for(const y of [-16.48-.1225,-16.48+.1225]){
 const edges=upright.filter(([a,b])=>Math.abs(a-x)<1e-6&&Math.abs(b-y)<1e-6).map(p=>p[2])
 assert(Math.max(...edges)-Math.min(...edges)>.25,'broken right-hand gable stud')
}
// Entire wall-end section must translate rigidly, including both corner
// mitres and the rake and sill on either side of the centreline.
const rows=Array(5).fill('#####')
let checked=0
for(const [front,[u,v]] of Object.entries(dirs)){
 const a={rows,floors:2,front,gables:[[{E:4,W:0}[front]??2,{N:0,S:4}[front]??2,front]],postWidth:28,studWidth:8}
 const src=compile(a).surfaces.Verge.verts
 for(const jetty of [1,14,23,28,48,80]){
  const next=compile({...a,jetty}).surfaces.Verge.verts
  assert.equal(next.length,src.length)
  for(const [i,[x,y,z]] of src.entries()){
   if((x-5)*u-(y+5)*v<4.51)continue
   near(next[i][0],x+u*jetty/100);near(next[i][1],y-v*jetty/100);near(next[i][2],z)
   checked++
  }
 }
}
const base={rows,floors:2,gables:[[2,4,'S']]}
const standard=compile(base),double=compile({...base,jetty:72,jetties:[[4,2,'E',51]]})
for(const [i,[x,y]] of standard.surfaces.Verge.verts.entries())if(x>=9.5&&y<=-9.5){
 const p=double.surfaces.Verge.verts[i];near(p[0],x+.51);near(p[1],y-.72)
}
assert(double.plan.some(([,n,x,y,z])=>n==='Post'&&x===10.51&&y===-10.72&&z===3))
for(const bendAxis of ['X','Y'])for(const bend of [-20,19]){
 const house=compile({...sliders,bendAxis,bend})
 for(const [,name,x,y] of house.plan){
  const m=house.surfaces[name]
  for(const [i,t] of m.faces.entries())if(m.materials[i]==='Boards')for(const [j,k] of t.entries()){
   const [u,v]=m.uvs[i][j],[a,b]=m.verts[k]
   // Check the phase in world space, including every clipped floor strip.
   near(u+(y+b)/2,Math.round(u+(y+b)/2));near(v-(x+a)/2,Math.round(v-(x+a)/2))
  }
 }
}
function covers(m,x,z){
 return m.faces.some(t=>{
  const p=t.map(j=>m.verts[j])
  const d=p.map(([a,,b],j)=>{const [c,,e]=p[(j+1)%3];return (x-a)*(e-b)-(z-b)*(c-a)})
  return Math.abs(d.reduce((a,b)=>a+b))>1e-9&&(d.every(v=>v>=-1e-8)||d.every(v=>v<=1e-8))
 })
}
for(const [style,frame,leaf,hinge,center] of [['arch','ArchFrame','ArchDoor',.312,1],['square','Doorway','Door',.31,1],['round','RoundFrame','RoundDoor',.862,2]]){
 for(const h of [.22,1.12,1.88,2.06]){
  assert(!covers(local[frame],center,h))
  assert(covers(local[leaf],center-hinge,h))
 }
 if(style!=='square'){
  const [x,z]=center===2?[.99,1.83]:[.41,2.29]
  assert(covers(local[frame],x,z));assert(!covers(local[leaf],x-hinge,z))
 }
 for(const [s,[u,v]] of Object.entries(dirs)){
  const edge=[2+2*u,2+2*v,s]
  const d=compile({rows,bays:[[0,...edge,'door']],doorStyles:[[...edge,style]]})
  const entry=d.doors[0],nav=walk(d),p=nav.spawn()
  assert(d.plan.some(q=>q[1]===frame));assert(d.plan.some(q=>q[1]===leaf))
  if(style==='round')assert(!d.plan.some(([,n,x,y])=>n==='Post'&&x===entry.center[0]&&y===entry.center[1]))
  near(nav.advance(p,-4*u,-4*v,true).h,0)
  assert(nav.advance(p,-4*u,-4*v,false).h<0)
 }
}
const windowPlan={rows:['##'],bays:[[0,0,0,'S','window'],[0,1,0,'S','door']]}
for(const shutters of ['open','closed','folded','none']){
 const d=compile({...windowPlan,shutters}),count=n=>d.plan.filter(p=>p[1]===n).length
 assert.equal(count('Shutter'),['open','closed'].includes(shutters)?2*count('Window'):0)
 assert.equal(count('Folded'),shutters==='folded'?count('Window'):0)
 if(shutters==='closed'){
  const pair=d.plan.filter(q=>q[1]==='Shutter'&&q[3]===-2.158)
  near(pair[0][2]+.54,pair[1][2]-.54)
  assert.deepEqual(pair.map(q=>q[5]),[0,180])
 }
}
const widths={postWidth:28,studWidth:8,joistWidth:7,girderWidth:36}
const d=compile({...base,...widths,palette:'blue',storybook:true,ceiling:'lime',lining:'panels',shutters:'closed'})
assert(d.surfaces.Canopy.materials.includes('BlueTile'))
assert(d.surfaces.PlankFloor.materials.includes('Limewash'))
near(d.surfaces.Post.verts[1][0]-d.surfaces.Post.verts[0][0],.28)
assert(d.surfaces.Ceiling1.faces.length>0)
assert.equal(local.Post.verts[0][0],-.115)
assert.throws(()=>solve({rows:['#'],doorStyles:[[0,0,'S','round']]}),/second straight/)
assert.throws(()=>solve({...acorn,bays:[...acorn.bays,[0,5,6,'W','wall'],[0,4,6,'W','wall']]}))
for(const bad of [{shutters:'short'},{palette:'invalid'},{skirting:1},{girderWidth:100},{postWidth:17},{studWidth:0},{joistWidth:NaN}])assert.throws(()=>solve({...base,...bad}))
console.log(checked,'projected verge vertices, bent floor UVs, entrances on all faces, shutter coverage and timber variants passed')
