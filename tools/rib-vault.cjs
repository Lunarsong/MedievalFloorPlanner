const {sweep,steps,section}=require('./timber.cjs')
// Each bay is divided into triangular webs. A shared parameterization
// keeps the diagonal and star ribs seated on the curved soffit.
function vault(g,K,polygon,H,style,shared=false,small=false){
 const {trim,gold,C}=K,large=H>6,b=small?.083:large?.321:.142
 const drop=small?.788:large?Math.min(4.42,H*.275):1.28,crown=H-(large?.218:.284)
 const sections=8
 const ornament=style==='star'
 const shade=C.tile==='Slates'?'ede6d9':'fff1d9'
 const line=(fn,w,depth,tint=trim,mat='Stone',n=sections)=>{
  const point=i=>fn(i/n).map((a,j)=>j===2?a-depth:a)
  // Cut all the ribs as continuous mouldings. Share one section at
  // each change of pitch, including on the steep sides of the web.
  const rings=steps(n,t=>{
   const i=Math.round(t*n),p=point(i),a=point(Math.max(0,i-1)),b=point(Math.min(n,i+1))
   const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
   const run=Math.hypot(dx,dy),len=Math.hypot(run,dz)
   const c=dx/run,s=dy/run,slope=dz/len
   return section(w/2,w/2,.13*w).map(([u,v])=>[
    p[0]+s*u+c*slope*v,p[1]-c*u+s*slope*v,p[2]-v*run/len])
  })
  sweep(g,rings,tint,mat)
 }
 function rib(path,w){
  line(path,w,.24*w)
  line(path,.32*w,.79*w,ornament?gold:'e1c49b',ornament?'Metal':'Stone')
 }
 function boss([x,y,z],r){
  g.drum(x,y,z-r*.83,r*.68,r,r*.57,trim,'Stone',8)
  g.band(x,y,z-.28*r,r,.36*r,'e4cba9','Stone',8)
  g.drum(x,y,z-1.04*r,.43*r,.694*r,.25*r,gold,'Metal',8)
 }
 for(let i=0;i<polygon.length;i++){
  const a=polygon[i],v=polygon[(i+1)%polygon.length]
  const xy=q=>a.map((x,j)=>x+(v[j]-x)*q)
  // Raise the webs quickly above the window heads. A long face with
  // several lights has a broader area of nearly level stone at the top.
  const power=Math.max(3,Math.ceil(Math.hypot(a[0]-v[0],a[1]-v[1])/(large?3:1.17)))
  const at=(t,q)=>[...xy(q).map(x=>x*t),crown-t*t*(.094+drop*Math.abs(2*q-1)**power)]
  for(let j=0;j<sections;j++)for(let k=0;k<sections;k++){
   const p=j/sections,t=(j+1)/sections,q=k/sections,u=(k+1)/sections
   const pts=[at(p,q),at(t,u),at(t,q)]
   if(j)pts.splice(1,0,at(p,u))
   g.face(pts,'Limewash',shade)
  }
  rib(t=>at(t,0),b*1.22)
  if(!shared||i)rib(t=>at(1,t),b*1.13)
  rib(t=>at(t,.5),b*.65)
  const [x,y,z]=at(1,0),inset=1-(small?.162:large?.77:.51)/Math.hypot(x,y)
  if(!shared||i>1)g.drum(x*inset,y*inset,z-b*1.88,b*.48,b*1.71,2.84*b,trim,'Stone',8)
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
module.exports={vault}
