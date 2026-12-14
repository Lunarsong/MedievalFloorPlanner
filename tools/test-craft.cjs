// Geometry regressions for the perimeter, landing and curved plan.
const assert=require('node:assert/strict')
const {compile}=require('./plan.cjs')
const {path}=require('./bend.cjs')
const parts=require('../models/local-meshes.json')
const rowan=require('../examples/plans/Rowan.json'),crescent=require('../examples/plans/Crescent.json')
const near=(a,b)=>assert(Math.abs(a-b)<1e-5,a+' vs '+b)
function world(d,filter){
 const result=[]
 for(const [,name,x,y,z,t] of d.plan){
  if(!filter(name))continue
  const m=d.surfaces[name]||parts[name],a=t*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
  const v=m.verts.map(([u,w,h])=>[x+c*u-s*w,y+s*u+c*w,z+h])
  for(const [i,f] of m.faces.entries())result.push({name,mat:m.materials[i],tri:f.map(j=>v[j]),uv:m.uvs[i]})
 }
 return result
}
function sample(faces,x,y){
 const hits=[]
 for(const {tri:[a,b,c],mat,name,uv} of faces){
  const i=b[0]-a[0],j=b[1]-a[1],k=c[0]-a[0],l=c[1]-a[1],det=i*l-j*k
  if(det<1e-10)continue
  const u=((x-a[0])*l-(y-a[1])*k)/det,v=((y-a[1])*i-(x-a[0])*j)/det
  if(u>=-1e-8&&v>=-1e-8&&u+v<=1.00000001)hits.push({name,mat,
   z:a[2]*(1-u-v)+b[2]*u+c[2]*v,uv:uv[0].map((n,t)=>n*(1-u-v)+u*uv[1][t]+v*uv[2][t])})
 }
 return hits.sort((a,b)=>b.z-a.z)
}
let rays=0
for(const loft of [true,false])for(const [curve,bow,relative] of [[40,64,false],[100,64,false],[0,0,false],[100,100,true]]){
 const d=compile({...rowan,loft,pitch:60,curve,bow,bias:-24,relative,wonk:100})
 const m=world(d,n=>['Wing1_Canopy','Wing1_Verge','Wallplate1','Knee','Bressummer2','Post','Oriel'].includes(n))
 for(let i=0;i<12;i++)for(const dx of [.035,.082,.112,.155,.25,.303]){
  const x=10+dx,y=-10.07-.474*i
  const h=sample(m,x,y)
  assert.equal(h[0]?.mat,'Slates',JSON.stringify({loft,x,y,curve,h:h.slice(0,2)}))
  rays++
 }
}
const base={...crescent,bend:0},d=compile(base)
const posts=d.plan.filter(it=>it[1]==='Post')
assert.equal(new Set(posts.map(p=>p.slice(2,5).join('/'))).size,posts.length)
assert(posts.some(([,n,x,y,z])=>x===18.52&&y===-12.6&&z===3))
const upper=world(d,k=>/^(PlankFloor|Bressummer1|Chimney1_Floor1)$/.test(k))
for(const x of [1.826,2.036,7.967,8.052,12.049,13.753,18.351])for(const y of [-12.319,-11.833,-7.273,-4.104,-3.882]){
 const hits=sample(upper,x,y).filter(h=>Math.abs(h.z-3)<1e-5)
 if(x>2&&x<4&&y> -10&&y< -6)continue // stair void
 assert.equal(hits.length,1,JSON.stringify({x,y,hits}))
 const [u,v]=hits[0].uv
 near(u+y/2,Math.round(u+y/2));near(v-x/2,Math.round(v-x/2));rays++
}
const stairs=world(d,n=>n==='Stair'||n==='PlankFloor')
for(const dy of [-.01,.01]){
 const hits=sample(stairs,3.066,-6+dy).filter(q=>Math.abs(q.z-3)<1e-5)
 assert.equal(hits.length,1)
 assert.equal(hits[0].name,dy<0?'Stair':'PlankFloor')
}
for(const bendAxis of ['X','Y'])for(const bend of [-20,12]){
 const bent=compile({...base,bend,bendAxis}),chart=path(bent)
 for(const p of [[2,-4],[10,-8],[17,-11]]){
  const q=chart.map(chart.map(p),true)
  near(p[0],q[0]);near(p[1],q[1])
 }
 for(const v of bent.views)for(const h of v.hinges)assert.deepEqual(bent.plan.find(q=>q[1]===h.leaf).slice(2,5),h.pivot)
 const faces=world(bent,n=>n.startsWith('PlankFloor')||n==='Bressummer1')
 for(const p of [[18.179,-12.277],[1.87,-4.089],[8.045,-10.375],[4.084,-11.966]]){
  const hits=sample(faces,...chart.map(p)).filter(h=>Math.abs(h.z-3)<1e-5)
  assert.equal(hits.length,1,JSON.stringify({bendAxis,p,hits}));rays++
 }
}
const scale=pitch=>compile({rows:['####','####'],pitch,relative:true,bow:80,curve:66}).roofs[0].profile
assert(scale(60).sweep>2*scale(30).sweep&&scale(60).drop>2*scale(30).drop)
for(const change of [{jetties:[[2,1,'W',12],[2,2,'W',2]]},{jetties:[[2,1,'W',81]]},{jetties:[[7,2,'E',65]]},{bendAxis:'Z'},{bend:21},{relative:1}])assert.throws(()=>compile({...rowan,...change}))
console.log(rays,'roof, floor and corner samples, matching floor UVs, landing, two bend axes, jetty and scale rules passed')
const partition=compile({rows:Array(6).fill('######'),floors:2,jetty:60,bays:[[1,3,5,'W','wall']]})
const inner=partition.wall.find(w=>!w.outer)
near(inner.startReturn||inner.endReturn,.60)
const {walk}=require('./walk.cjs')
assert(!walk(partition).valid(6.02,12.3,3))
