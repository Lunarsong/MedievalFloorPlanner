// Run without the viewer. Test the manufactured faces as well as the layout.
const assert=require('node:assert/strict')
const {compile,dirs}=require('./plan.cjs')
const example=require('../examples/plans/Mercer.json')
const sub=(a,b)=>a.map((x,i)=>x-b[i])
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
function hit(p,d,[a,b,c]){
 const u=sub(b,a),v=sub(c,a),h=cross(d,v),det=dot(u,h)
 if(Math.abs(det)<1e-10)return false
 const w=sub(p,a),s=dot(w,h)/det,q=cross(w,u),t=dot(d,q)/det
 return s>=-1e-8&&t>=-1e-8&&s+t<=1+1e-8&&dot(v,q)/det>1e-6
}
let runs=0,rays=0
function check(input){
 const {roofs,plan,levels,views,surfaces,recipe,last}=compile(input)
 const parts=key=>plan.filter(p=>p[1]===key)
 assert.equal(views.length,recipe.dormers.length)
 assert.equal(parts('PlankFloor').length,levels.reduce((s,l)=>s+l.cells.length,0)+(recipe.loft?levels.at(-1).cells.length:0)-2*last)
 assert.equal(parts('Stair').length,last)
 assert.equal(parts('Knee').length,recipe.loft?levels.at(-1).edges.length:0)
 assert.equal(parts('Oriel').length,recipe.bays.filter(b=>b.at(-1)==='oriel').length)
 assert.equal(roofs.reduce((n,r)=>n+r.cells.length,0),levels[0].cells.length)
 const faces=[],fields=roofs.map(()=>[])
 const key=p=>p.slice(0,2).map(x=>Math.round(x*1e6)).join('/')
 for(const [name,m] of Object.entries(surfaces)){
  if(name.includes('Sash'))continue
  for(const [i,tri] of m.faces.entries()){
   const pts=tri.map(j=>m.verts[j]),[a,b,c]=pts
   const n=cross(sub(b,a),sub(c,a))
   assert(Math.hypot(...n)>1e-10,'degenerate '+name)
   const [[x,y],[u,v],[r,s]]=m.uvs[i]
   assert(Math.abs((x-u)*(y-s)-(y-v)*(x-r))>1e-11,'singular UV '+name)
   faces.push([name,pts])
   if(m.materials[i]!=='Slates')continue
   assert(n[2]>0)
   if(name.startsWith('Oriel'))continue // independent tiled bay caps
   fields[Number(name.match(/^Wing(\d+)_/)?.[1])||0].push(pts)
  }
 }
 for(const view of views){
  for(const h of view.hinges)assert.deepEqual(parts(h.leaf)[0].slice(2,5),h.pivot)
  const [x,y]=sub(view.target,view.eye),l=Math.hypot(x,y)
  for(const offset of [-.27,0,.27]){
   const tgt=[view.target[0]-offset*y/l,view.target[1]+offset*x/l,view.target[2]]
   const d=sub(tgt,view.eye)
   for(const [name,pts] of faces)assert(!hit(view.eye,d,pts),view.name+' blocked by '+name+' in '+recipe.name)
   rays++
  }
 }
 // A deck should leave only its outside contour unmatched. Pair projected
 // edges in reverse order so a crack, flipped face or T junction fails here.
 for(const [i,roof] of roofs.entries()){
  const perimeter=new Map()
  for(const tri of fields[i])for(const [k,p] of tri.entries()){
   const a=key(p),b=key(tri[(k+1)%3])
   assert.notEqual(a,b)
   if(perimeter.delete(b+'>'+a))continue
   assert(!perimeter.has(a+'>'+b))
   perimeter.set(a+'>'+b,p)
  }
  // The two short returns at the ends of each abutment are also exposed.
  const returns=roof.edges.filter(e=>e.attach!==roof.edges.find(b=>key(b.a)===key(e.b)).attach)
  assert.equal(perimeter.size,2*roof.edges.length+returns.length,'extra exposed roof edges in '+recipe.name)
  const ends=[...perimeter.keys()].map(k=>k.split('>'))
  assert.deepEqual(ends.map(p=>p[0]).sort(),ends.map(p=>p[1]).sort())
 }
 // At abutments sample only the roof owning that cell. A patterned, off-axis
 // grid avoids false double-hits on triangle boundaries and centre lines.
 for(const [i,r] of roofs.entries())for(const [x,y] of r.cells){
  for(const u of [.033,.63,1.96])for(const v of [.081,.977,1.945]){
   const p=[2*x+u,-2*y-v,50]
   const hits=fields[i].filter(t=>hit(p,[0,0,-1],t))
   assert(hits.length>0,'uncovered area at '+key(p))
   assert.equal(hits.length,1,'overlap at '+key(p))
  }
 }
 runs++
}
for(const name of ['Hall','Inn','Court','Lodge'])check(require('../examples/plans/'+name+'.json'))
for(const [pitch,curve,bow,bias,wonk] of [[49,32,46,18,65],[60,0,65,-50,100],[51,40,65,50,100],[52,0,0,0,0]]){
 for(const jetty of [0,54,80])check({...example,jetty,pitch,curve,bow,bias,wonk})
}
const rows=['######','######','######','######','######','######']
const edges=[[0,2,'W'],[5,4,'E'],[1,0,'N'],[2,5,'S']]
for(const front in dirs)for(const floors of [2,3]){
 const base={rows,front,jetty:70,floors,loft:true,wonk:93,bow:61}
 check({...base,dormers:edges})
 check({...base,gables:edges.filter(e=>'NS'.includes(e[2])),dormers:edges.slice(0,2)})
 check({...base,gables:edges.filter(e=>'EW'.includes(e[2])),dormers:edges.slice(2)})
}
check({rows:['11###22','11###22','..###..','..###..','..###..'],floors:3,loft:true,gables:[[3,4,'S'],[0,1,'W'],[6,0,'E']]})
for(const change of [{rows:['2']},{jetty:81},{gables:[[3,7,'S'],[2,7,'W']]},{gables:[[4,2,'E']]},{bays:[[1,4,2,'E','oriel']]},{loft:'yes'},{front:'NE'},{bow:-5},{wonk:101}]){
 assert.throws(()=>compile({...example,...change}))
}
console.log(runs,'roof and floor assemblies,',rays,'clear lines of sight through open dormers')
