const {sweep,steps,section}=require('./timber.cjs')
const {pointed}=require('./gothic.cjs')
const hallDrop=H=>Math.min(4.42,H*.275)
const hallPower=2.7
// Side lights may straddle two bays. Measure the soffit above the
// whole pointed opening, including the fall towards either springer.
function hallOrder(room,H){
 const {D,R,x,y}=room
 const count=Math.max(2,Math.round(D/5)),q=D/count
 const headroom=(at,rot,r,rise,grand)=>{
  const head=pointed(0,0,r,rise,32)
  let height=H
  for(let i=0;i<=32;i++){
   const [u,z]=head(i),station=u*(rot>=180?-1:1)
   const k=rot%180?Math.abs((at[1]+station-y+D)%(2*q)-q)/q:
    Math.abs(at[0]+station-x)/(R*(1-.52/q))
   const soffit=H-.218-(hallDrop(H)+.094)*Math.min(k,1)**hallPower
   // Allow for the projecting rib at the inner return.
   height=Math.min(height,soffit-.514+rise-z+(grand?.88:.58))
  }
  return height===H?H:Math.floor(height*100)/100
 }
 // The lower of the two normalized distances selects the web at
 // this point. Rods terminate inside that web, away from the roof.
 const anchor=(u,station)=>{
  const k=Math.min(Math.abs(u)/(R*(1-.52/q)),Math.abs((station-y+D)%(2*q)-q)/q)
  return H-.218-(hallDrop(H)+.094)*k**hallPower+.119
 }
 return {count,q,headroom,anchor}
}
// Each bay is divided into triangular webs. A shared parameterization
// keeps the diagonal and star ribs seated on the curved soffit.
function vault(g,K,polygon,H,style,shared=false,small=false,finish='classic'){
 const {trim,gold,C}=K,large=H>6,b=small?.083:large?.321:.142
 const drop=small?.788:large?hallDrop(H):1.28,crown=H-(large?.218:.284)
 const enamel=finish==='illuminated'
 const sections=large?Math.max(20,Math.min(40,Math.ceil(Math.max(...polygon.map(([x,y])=>Math.hypot(x,y)))*2))):16
 // Locate the vault on the room side of the masonry. Keep the end
 // planes of adjoining nave bays fixed so they share a transverse arch.
 const minRadius=Math.min(...polygon.map(([x,y],i)=>{
  const [u,v]=polygon[(i+1)%polygon.length]
  return (x*v-y*u)/Math.hypot(x-u,y-v)
 }))
 const inset=1-(small?.396:large?.52:.562)/minRadius
 const rim=polygon.map(([x,y])=>[x*inset,large?y:y*inset])
 const ornament=style==='star'
 const shade=C.tile==='Slates'?'ede6d9':'fff1d9'
 const line=(fn,w,depth,tint=trim,mat='Stone',n=sections,mitre=false)=>{
  const point=i=>fn(i/n).map((a,j)=>j===2?a-depth:a)
  // Cut all the ribs as continuous mouldings. Share one section at
  // each change of pitch, including on the steep sides of the web.
  const rings=steps(n,t=>{
   const i=Math.round(t*n),p=point(i),a=point(Math.max(0,i-1)),b=point(Math.min(n,i+1))
   const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
   const run=Math.hypot(dx,dy),len=Math.hypot(run,dz)
   // Return the face of a side arch to the common bay plane.
   // A square end would stick through the arch of the next bay.
   const c=dx/run,s=dy/run,slope=mitre&&(!i||i===n)?0:dz/len
   return section(w/2,w/2,.13*w).map(([u,v])=>[
    p[0]+s*u+c*slope*v,p[1]-c*u+s*slope*v,p[2]-v*run/len])
  })
  sweep(g,rings,tint,mat,false,true,true,true)
 }
 function rib(path,w,n=sections,mitre=false){
  line(path,w,.24*w,trim,'Stone',n,mitre)
  if(enamel){
   line(path,.55*w,.74*w,C.edge,'Pigment',n,mitre)
   line(path,.148*w,1.043*w,gold,'Metal',n,mitre)
  }else line(path,.32*w,.79*w,ornament?gold:'e1c49b',ornament?'Metal':'Stone',n,mitre)
 }
 function boss([x,y,z],r){
  g.drum(x,y,z-r*.83,r*.68,r,r*.57,trim,'Stone',8)
  g.band(x,y,z-.28*r,r,.36*r,'e4cba9','Stone',8)
  g.drum(x,y,z-1.04*r,.43*r,.694*r,.25*r,gold,'Metal',8)
  if(enamel){
   g.band(x,y,z-1.09*r,.396*r,.067*r,C.edge,'Pigment',16)
   g.drum(x,y,z-1.29*r,.074*r,.268*r,.218*r,'79c4bf','Metal',8)
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4
    g.drum(x+.522*r*Math.cos(a),y+.522*r*Math.sin(a),z-.993*r,.052*r,.105*r,.106*r,C.cloth,'Pigment',8)
   }
  }
 }
 for(let i=0;i<polygon.length;i++){
  const j=(i+1)%rim.length,a=rim[i],v=rim[j]
  const xy=q=>a.map((x,k)=>x+(v[k]-x)*q)
  const half=Math.hypot(v[0]-a[0],v[1]-a[1])/2
  const axis=[(v[0]-a[0])/(2*half),(v[1]-a[1])/(2*half)]
  const radial=a[0]*axis[1]-a[1]*axis[0]
  // Cylindrical webs intersect along the diagonal ribs. A station k
  // runs from one springing to the next. Unroll the curved distance
  // exactly once across a web, never restart the UVs per triangle.
  const power=large?hallPower:small?2.3:3.2
  const rise=drop+.094
  const height=k=>crown-rise*Math.abs(k)**power
  const at=(t,q)=>[...xy(q).map(x=>x*t),height(t*(2*q-1))]
  const normal=k=>{
   const slope=-Math.sign(k)*power*rise*Math.abs(k)**(power-1)/half
   return [axis[0]*slope,axis[1]*slope,-1]
  }
  const station=(k,u)=>{
   const q=(1+k)*.5,t=Math.abs(k)
   const row=(p,d)=>({p,n:normal(k),uv:[u/3,d/3]})
   return {end:row(at(1,q),radial),inner:row(at(t,k>0?1:0),t*radial),
    wall:[...polygon[i].map((x,l)=>x+(polygon[j][l]-x)*q),height(k)]}
  }
  const count=sections*2
  // Give adjoining webs a common texture origin at the boss, even
  // when their springing spans differ (for example a rectangular nave).
  let arc=0
  for(let k=1;k<=sections;k++)arc-=Math.hypot(half/sections,height(k/sections)-height((k-1)/sections))
  let prev=station(-1,arc)
  for(let k=1;k<=count;k++){
   const u=k/sections-1
   arc+=Math.hypot(half/sections,height(u)-height(u-1/sections))
   const next=station(u,arc)
   const strip=[prev.end]
   if(k>1)strip.push(prev.inner)
   if(k<count)strip.push(next.inner)
   strip.push(next.end)
   g.face(strip.map(r=>r.p),'Limewash',shade,strip.map(r=>r.uv),strip.map(r=>r.n))
   // A splayed stone return beds the projecting wall arch in the
   // inner face, including the shallow wall behind a turret entrance.
   if(!large||i%2){
    const lower=r=>[r.wall[0],r.wall[1],r.wall[2]-b*.47]
    g.face([prev.end.p,next.end.p,lower(next),lower(prev)],'Stone',trim)
   }
   prev=next
  }
  rib(t=>at(t,0),b*1.22)
  if(!shared||i)rib(t=>at(1,t),b*1.36,count,large&&i%2===1)
  rib(t=>at(t,.5),b*.65)
  const [x,y,z]=at(1,0)
  if(!shared||i>1){
   // Chamfered springer below the three converging ribs.
   const r=1.47*b
   g.drum(x,y,z-2.54*b,.41*r,r,1.56*b,trim,'Stone',8)
   g.band(x,y,z-1.04*b,r*1.02,.29*b,gold,'Metal',8)
   g.drum(x,y,z-.75*b,r,r*1.17,.51*b,trim,'Stone',8)
   g.band(x,y,z-.24*b,r*1.19,.62*b,'ebd7b3','Stone',8)
  }
  if(!ornament)continue
  for(const s of [-1,1]){
   const secondary=t=>at(.59+.41*t,.5+s*.5*t)
   const lierne=t=>at(.59-.26*t,.5+s*.5*t)
   rib(secondary,b*.65)
   rib(lierne,b*.84)
  }
  boss(at(.59,.5),1.24*b)
  boss(at(.33,0),1.19*b)
 }
 // A deeper pendant receives all the ribs around a narrow lantern.
 boss([0,0,crown],b*(small?2.84:2.27))
}
module.exports={vault,hallOrder}
