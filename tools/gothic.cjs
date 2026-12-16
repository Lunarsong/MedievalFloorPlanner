// Ribs in the plane of a window. One mitred section at each station
// avoids the little square end caps left by a chain of separate bars.
function moulding(g,path,y,width,depth,tint,closed=false,material='Stone'){
 const n=path.length
 const sections=path.map(([x,z],i)=>{
  const [a,b]=path[i-1]||(closed?path[n-1]:path[i])
  const [c,d]=path[i+1]||(closed?path[0]:path[i])
  const k=.5*width/Math.hypot(c-a,d-b),u=(d-b)*k,v=(a-c)*k
  return [[x-u,y-depth,z-v],[x+u,y-depth,z+v],[x+u,y,z+v],[x-u,y,z-v]]
 })
 for(let i=0;i<(closed?n:n-1);i++)g.loft(sections[i],sections[(i+1)%n],material,tint,false)
 if(!closed){
  g.face(sections[0].slice().reverse(),material,tint)
  g.face(sections[n-1],material,tint)
 }
}
// A recessed reveal with a raised fillet. Cut the stone shoulders
// and the strip from a single profile so they share their arrises.
function reveal(g,path,depth,trim,gold){
 const profile=[[-.113,-.012],[-.113,.172],[-.078,.226],[-.043,.226],[-.027,.254],
  [.027,.254],[.043,.226],[.078,.226],[.113,.172],[.113,-.012]]
 let previous
 for(const [i,[x,z]] of path.entries()){
  const [a,b]=path[i-1]||path[i],[c,d]=path[i+1]||path[i]
  const length=Math.hypot(c-a,d-b),u=(d-b)/length,v=(a-c)/length
  const ring=profile.map(([offset,h])=>[x+u*offset,depth+h,z+v*offset])
  if(previous)for(let j=0;j<profile.length-1;j++){
   const metal=j>=3&&j<=5
   g.face([previous[j],ring[j],ring[j+1],previous[j+1]],metal?'Metal':'Stone',metal?gold:trim)
  }
  previous=ring
 }
}
function foil(g,x,y,z,r,tint){
 const pts=Array.from({length:48},(_,i)=>{
  const a=i*Math.PI/24,d=r*(.785+.215*Math.cos(4*a))
  return [x+d*Math.cos(a),z+d*Math.sin(a)]
 })
 moulding(g,pts,y,.167*r,.33*r,tint,true)
}
function tracery(g,x,y,foot,spring,r,rise,grand,trim){
 if(!grand&&r>1.07)return triplet(g,x,y,foot,spring,r,rise,trim)
 const split=spring-Math.min(r*.5,(spring-foot)*.27)
 const eye=Math.min(.406*r,.29*(spring+rise-split))
 const thick=Math.min(.146,r*.119),depth=grand?.224:.134
 const crown=spring+rise-eye*1.43
 const cusp=crown-eye*.75
 g.box(x,y+.037,foot,thick,depth,cusp-foot,trim)
 for(const s of [-1,1]){
  // A pair of cusped lights meet beneath a quatrefoil eye.
  const side=(cusp-split)>r*1.6?
   [[-1,0],[-.93,.33],[-.68,.47],[-.5,.49],[-.49,.67],[-.35,.86],[0,1]]:
   [[-1,0],[-.88,.38],[-.64,.57],[-.45,.547],[-.341,.78],[0,1]]
  const arch=side.concat(side.slice(0,-1).reverse().map(([u,h])=>[-u,h]))
  // Spring from opposite shoulders of the mullion. Starting both
  // fillets on its axis leaves a pair of coincident faces at the fork.
  const shoulder=thick*.904
  const points=arch.map(([u,h])=>[x+s*(r+shoulder)*.5+u*(r-shoulder)*.5,split+(cusp-split)*h])
  moulding(g,points,y+.086,thick*.76,depth,trim)
  moulding(g,[[x+s*(r+shoulder)*.5,cusp],[x+s*.97*eye,crown],[x+s*r*.53,crown+.36*eye]],y+.074,thick*.73,depth,trim)
 }
 foil(g,x,y+.062,crown,eye,trim)
}
function hood(g,x,y,spring,curve,n,t,trim,grand){
 const w=grand?.153:.076,outer=Array.from({length:n+1},(_,i)=>curve(i,t+.017))
 moulding(g,outer,y-.146,w,grand?.263:.18,trim)
 for(const [u] of [outer[0],outer[n]]){
  g.box(u,y-.175,spring-w*2.3,w*2.37,w*2.89,2.47*w,'ceb79a')
  g.drum(u,y-.215,spring-4*w,.24*w,w*1.25,2*w,trim,'Stone',6)
 }
}
// Passage, voussoirs and successive archivolts share one pointed head.
function pointed(x,spring,r,rise,n){
 return (i,j=0)=>{
  const total=1.141,a=(2*i/n-1)*total
  return [x+(r+j)*Math.sin(a)/Math.sin(total),spring+(rise+j*1.29)*(Math.cos(Math.abs(a)+.37)-Math.cos(total+.37))/(Math.cos(.37)-Math.cos(total+.37))]
 }
}
module.exports={moulding,reveal,foil,tracery,hood,pointed}

// Three cusped lights below a pierced roundel. Fine bronze saddle bars
// sit behind the stone fillets so the ribs read from the gallery too.
function triplet(g,x,y,foot,spring,r,rise,trim){
 const eye=Math.min(r*.296,rise*.293),cz=spring+rise-1.49*eye
 const base=spring-.49,thick=Math.min(.132,r*.089)
 const arch=[[-1,0],[-.95,.33],[-.78,.54],[-.59,.57],[-.66,.65],[-.42,.84],[0,1]]
 for(let i=-1;i<=1;i++){
  const peak=i?spring+.275*rise:cz-eye
  const curve=arch.concat(arch.slice(0,-1).reverse().map(([a,b])=>[-a,b]))
  // Two neighbouring lights spring from opposite shoulders of the
  // same capital, leaving the centre for the stem leading to the eye.
  const shoulder=.86*thick
  const run=curve.map(([a,b])=>{
   // Keep the two outermost springers seated in the jambs.
   const reach=r/3-(a*i>0?0:shoulder)
   return [x+2*i*r/3+a*reach,base+b*(peak-base)]
  })
  moulding(g,run,y+.174,thick*.81,.24,trim)
 }
 for(const s of [-1,1]){
  const u=x+s*r/3
  g.box(u,y+.089,foot,thick,.265,base-foot+.02,trim)
  g.box(u,y-.05,foot,thick*.52,.079,base-foot,'e5cca1')
  for(const b of [foot,base-.10])g.box(u,y+.051,b,thick*1.64,.323,.115,trim)
  moulding(g,[[u,base],[u,cz-.35*eye],[x+s*eye,cz],[x+s*r*.53,cz+.26*eye]],y+.12,thick*.79,.168,trim)
 }
 for(let j=1;j<=2;j++)g.box(x,y+.166,foot+(base-foot)*j/3,2*r,.055,.036,'574940','Metal')
 const rim=Array.from({length:48},(_,i)=>[x+Math.cos(i*Math.PI/24)*eye,cz+Math.sin(i*Math.PI/24)*eye])
 moulding(g,rim,y+.177,.088,.212,trim,true)
 foil(g,x,y+.135,cz,eye*.93,'dbbb84')
}
