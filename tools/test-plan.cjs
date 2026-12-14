// Exhaust small orthogonal masks. Any valid outline must have the same
// projected roof area as a 380 mm offset, including the fitted dormers.
const assert=require('node:assert/strict')
const {compile,solve,dirs,has,id}=require('./plan.cjs')
const parts=require('../models/local-meshes.json')
let tested=0
function check(input){
 const {cells,edges,surfaces,recipe,wall,stairs,plan,folds,lights}=compile(input)
 const {floors,rows}=recipe
 const wallEdges=wall.map(({f,x,y,side})=>id(f,x,y,side))
 assert.equal(wallEdges.length,new Set(wallEdges).size)
 assert.equal(wall.filter(b=>b.outer).length,edges.length*floors)
 assert(!!stairs===(floors>1))
 const placed=part=>plan.filter(it=>it[1]===part)
 assert.equal(placed('PlankFloor').length,cells.length*floors-2*(floors-1))
 assert.equal(placed('Stair').length,floors-1)
 assert.equal(placed('Post').length,new Set(placed('Post').map(r=>r.slice(2,5).join())).size)
 assert.equal(lights.length,Object.keys(surfaces).filter(n=>/^Dormer\d+$/.test(n)).length)
 for(const [,n,x,y,z,a] of plan){
  assert(parts[n]||surfaces[n])
  assert([x,y,z,a].every(Number.isFinite))
  if(n==='Setts')assert(!has(rows,x/2,-1-y/2))
 }
 if(stairs)for(const [,n,x,y,z,a] of placed('Stair')){
  const t=a*Math.PI/180
  for(const [k,[i,j]] of stairs.cut.entries()){
   assert(Math.abs(x+Math.cos(t)-(2*k+1)*Math.sin(t)-(2*i+1))<1e-6)
   assert(Math.abs(y+Math.sin(t)+(2*k+1)*Math.cos(t)-(-2*j-1))<1e-6)
   assert(!placed('PlankFloor').some(p=>p[2]===2*i&&p[3]===-2*j-2&&p[4]===z+3))
  }
 }
 const turn=edges.map(({a,rot})=>(360+rot-edges.find(({b})=>a.join()===b.join()).rot)%360)
 const corners=turn.filter(a=>a===90).length,concave=turn.filter(a=>a===270).length
 assert.equal(folds.filter(f=>f.type==='valley'&&f.outer).length,concave)
 const outer=cells.length*4+edges.length*2*.38+(corners-concave)*.38**2
 let area=0
 const depths=new Map()
 for(const [name,m] of Object.entries(surfaces)){
  assert.equal(m.faces.length,m.uvs.length)
  for(const [i,tri] of m.faces.entries()){
   const [a,b,c]=tri.map(j=>m.verts[j])
   const [x,y,z]=b.map((v,j)=>v-a[j]),[u,v,w]=c.map((v,j)=>v-a[j])
   const ar=Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)
   assert(Number.isFinite(ar)&&ar>1e-10,name+' degenerate triangle '+i)
   const [[l,t],[r,s],[o,f]]=m.uvs[i]
   assert(Math.abs((r-l)*(f-t)-(s-t)*(o-l))>1e-11,name+' degenerate UV '+i)
   if(m.materials[i]!=='Slates')continue
   const projection=(x*v-y*u)/2
   assert(projection>0)
   area+=projection
   if(name!=='Canopy')continue
   for(const p of [a,b,c]){
    const key=p.slice(0,2).map(v=>v.toFixed(6)).join()
    if(depths.has(key))assert(Math.abs(depths.get(key)-p[2])<1e-6)
    depths.set(key,p[2])
   }
   for(const {a:[ax,ay],b:[bx,by]} of lights){
    const x=(a[0]+b[0]+c[0])/3-(ax+bx)/2,y=(a[1]+b[1]+c[1])/3-(ay+by)/2
    const across=(x*(bx-ax)+y*(by-ay))/2,d=(y*(bx-ax)-x*(by-ay))/2
    assert(Math.abs(across)>=.73||d<=.35||d>=1.05,'slate in dormer opening')
   }
  }
 }
 assert(Math.abs(area-outer)<1e-6,'unexpected roof area '+area)
 tested++
}
for(let n=1;n<512;n++){
 const rows=Array.from({length:3},(_,i)=>Array.from({length:3},(_,j)=>n&(1<<(3*i+j))?'#':'.').join(''))
 try{solve({rows})}catch(e){assert.match(e.message,/islands|corners/);continue}
 check({rows,curve:n%2?0:40})
}
console.log(tested,'connected 3 × 3 masks')
for(const p of ['Hall','Inn','Lodge','Court']){
 const obj=require('../examples/plans/'+p+'.json')
 for(const [pitch,curve] of [[28,40],[60,0],[48,21],[60,40]])check({...obj,pitch,curve})
}
for(const s in dirs){
 for(const floors of [2,3]){
  const rows=Array(6).fill('######')
  check({rows,floors,stair:[2,2,s],dormers:[[0,2,'W'],[5,4,'E'],[1,0,'N'],[2,5,'S']]})
 }
}
for(const bad of [{rows:['#.#']},{rows:['##','.#.']},{rows:['#'],floors:2},{rows:['###'],dormers:[[1,0,'N']]},
 {rows:['##'],bays:[[0,0,0,'E','wall']]},{rows:['##'],bays:[[0,0,0,'E','window']]},
 {rows:['##'],bays:[[0,0,0,'E','door'],[0,1,0,'W','door']]},{rows:['##'],pitch:Infinity},{rows:['#'],stair:[0,0,'N']}]){
 assert.throws(()=>compile(bad))
}
console.log('Verified',tested,'grid plans plus invalid examples')
