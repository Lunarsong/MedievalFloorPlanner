// Inspect the actual end cuts, including the less visible back of each joint.
const assert=require('node:assert/strict')
const {trusses}=require('./truss.cjs')
const {compile}=require('./plan.cjs')
const hall=require('../examples/buildings/ConcertHall.json')
const vesper=require('../examples/plans/Vesper.json')
const min={braceBend:-24,postBend:-8,beamBend:-8,postWidth:18,studWidth:8,girderWidth:16,timberVariation:0}
const max={braceBend:24,postBend:8,beamBend:8,postWidth:28,studWidth:21,girderWidth:36,timberVariation:100}
// Ray through the brace corner in the direction of wall depth. It should
// hit timber both in front of and behind the cut, for every arris.
function encloses(faces,[x,y,z]){
 let a=Infinity,b=-Infinity
 for(const pts of faces)for(let j=2;j<pts.length;j++){
  const [p,q,r]=[pts[0],pts[j-1],pts[j]]
  const u=q[0]-p[0],v=q[2]-p[2],s=r[0]-p[0],t=r[2]-p[2],det=u*t-s*v
  if(Math.abs(det)<1e-12)continue
  const l=((x-p[0])*t-(z-p[2])*s)/det,m=(u*(z-p[2])-v*(x-p[0]))/det
  if(Math.min(l,m,1-l-m)<-1e-7)continue
  const h=p[1]*(1-l-m)+l*q[1]+m*r[1]
  a=Math.min(a,h);b=Math.max(b,h)
 }
 return a<y&&b>y
}
let checked=0
for(const L of [22,24,36])for(const storybook of [false,true])for(const s of [max,min,{...max,gableWonk:100},{...min,gableWonk:100},{...min,timberVariation:100,beamBend:8,braceBend:24},{...max,beamBend:-8,postBend:-8}]){
 const edges=Array.from({length:L/2},(_,i)=>({a:[i*2,0],b:[i*2+2,0],gable:true,rot:0,rose:true}))
 const cuts=[],posts=[],ties=[]
 let stock
 const g={loft(){},face(p,mat,tint){
  if(p.length===8)stock=tint==='dda268'?posts:tint==='b5754b'?ties:null
  if(stock)stock.push(p)
  if(tint==='c99057'&&p.length===8)cuts.push(p)
 }}
 trusses(g,edges,(x,y)=>[x,y,Math.min(x,L-x)],p=>p,0,{...s,storybook})
 assert(cuts.length>0)
 for(const [i,cap] of cuts.entries())for(const p of cap){
  assert(encloses(i%2?ties:posts,p),JSON.stringify({L,storybook,s,i,p}))
  checked++
 }
}
console.log(checked,'brace corners seated inside posts and ties.')
for(const [r,id] of [[hall,'Verge/1/4/2'],[vesper,'TurretRoom/1/7/2/E']]){
 function mesh(style,extra={}){
  const d=compile({...r,...extra,overrides:{...r.overrides,[id]:style}})
  const key=d.plan[d.components.findIndex(c=>c.id===id)][1],m=d.surfaces[key]
  assert(m.verts.every(p=>p.every(Number.isFinite))&&m.uvs.every(t=>t.every(a=>a.every(Number.isFinite))))
  return m.verts
 }
 const base=mesh(min)
 if(r===hall)assert.notDeepEqual(mesh({...min,gableWonk:100}),base)
 for(const k of Object.keys(max))assert.notDeepEqual(mesh({...min,[k]:max[k]}),base,id+' ignored '+k)
 for(const [bend,bendAxis] of [[20,'X'],[-20,'Y']])mesh(max,{bend,bendAxis,ports:[],abutments:[]})
 console.log(id,'width, variation, bending and both plan axes passed.')
}

// Across the high gable there must be a single UV per plaster vertex on
// each side, with no buried partition across the wall at a metre station.
const skin=compile(hall).surfaces.Verge
const phase=new Map()
let shared=0
for(const [i,f] of skin.faces.entries()){
 if(skin.materials[i]!=='Limewash')continue
 const pts=f.map(j=>skin.verts[j])
 if(!pts.every(([x,y])=>Math.abs(y+36)<.08))continue
 const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1])
 assert(Math.max(...xs)-Math.min(...xs)>0,'Internal plaster return')
 if(Math.max(...ys)-Math.min(...ys)>.001)continue
 for(const [j,p] of pts.entries()){
  const key=p.join(),uv=skin.uvs[i][j]
  if(phase.has(key)){assert(uv.every((v,k)=>Math.abs(v-phase.get(key)[k])<1e-9),'Discontinuous plaster UV');shared++}
  phase.set(key,uv)
 }
}
assert(shared>80)
console.log('Continuous plaster on both gable faces passed.')

// Measure perpendicular to the arch in elevation. The changing length of
// the bevelled section alone would miss a pinch beside the compass.
for(const style of [{},{braceBend:13,beamBend:-4,postBend:4,timberVariation:92,gableWonk:96},{braceBend:24},{braceBend:-24}]){
 const edges=Array.from({length:12},(_,i)=>({a:[i*2,0],b:[i*2+2,0],gable:true,rot:0,rose:true}))
 const arms=[]
 let arm
 trusses({loft(){},face(p,mat,tint){
  if(p.length===8){
   if((!arm||arm.length)&&tint==='c99057')arms.push(arm=[])
   else if(tint!=='c99057')arm=null
  }else if(arm&&p.length===4)arm.push(p[2])
 }},edges,(x,y)=>[x,y,Math.min(x,24-x)],p=>p,0,{storybook:true,...style})
 let measured=0
 for(const points of arms){
  const rings=Array.from({length:14},(_,i)=>points.slice(8*i,8*i+8))
  const centres=rings.map(r=>[0,2].map(k=>r.reduce((a,p)=>a+p[k]/8,0)))
  if(Math.abs(centres.at(-1)[0]-centres[0][0])<2)continue
  const widths=[]
  for(let i=2;i<11;i++){
   const [dx,dz]=centres[i+1].map((x,k)=>x-centres[i-1][k])
   const v=rings[i].map(([x,,z])=>(x*dz-z*dx)/Math.hypot(dx,dz))
   widths.push(Math.max(...v)-Math.min(...v))
  }
  assert(Math.min(...widths)>.66&&Math.max(...widths)<.80,'Pinched or bulging compass arch')
  // Both edges of the front bevel must advance monotonically around
  // the turn. A reversed quad at a seat makes a sliver of back face.
  for(let i=1;i<rings.length;i++){
   const p=[rings[i-1][1],rings[i][1],rings[i][0],rings[i-1][0]]
   for(let j=0;j<4;j++){
    const a=p[j],b=p[(j+1)%4],c=p[(j+2)%4]
    assert((b[0]-a[0])*(c[2]-a[2])>(b[2]-a[2])*(c[0]-a[0]),'Folded arch')
   }
  }
  measured++
 }
 assert.equal(measured,2)
}
