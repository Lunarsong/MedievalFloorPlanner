// Round metalwork seated on the actual tower outline. The little drum
// keeps the glazing vertical even on a swept or very shallow cupola.
const {PI,sin,cos,hypot}=Math
const {sweep}=require('./timber.cjs')
const tau=2*PI
function cupola(g,K,r,core,R,pitch){
 const {C,trim,gold}=K
 const count=R>=7?16:12,N=count*6
 const rise=R*1.16*pitch/47,base=R*.36+.38
 const lean=(r.apex==='east'?1:r.apex==='west'?-1:0)*R*.24
 const s=R/6
 if(core){
  const ring=(d,h)=>core.polygon.map(([x,y])=>[x*(1+d/R),y*(1+d/R),h])
  g.loft(ring(.07,-.29),ring(.35,.06),'Stone',trim)
  g.loft(ring(.35,.06),ring(.23,.23),'Metal',gold)
  g.loft(ring(.23,.23),ring(.12,.31),'Stone',trim)
 }else g.band(0,0,-.14,R+.15,.42,trim,'Stone',N)
 const drum=(z,a,b,h,color,mat='Metal')=>g.drum(0,0,z,R*a,R*b,h,color,mat,N)
 drum(.27,1.04,1,.22,trim,'Stone')
 drum(.47,.98,.98,base-.55,C.stone,'Stone')
 drum(.48,1.016,1.003,.13,gold)
 drum(base-.32,1,1.073,.26,trim,'Stone')
 drum(base-.09,1.078,1.065,.17,gold)
 for(let j=0;j<count;j++){
  const a=tau*j/count,u=[-sin(a),cos(a),0],v=[0,0,1]
  const p=(x,y,z)=>[cos(a)*y-sin(a)*x,sin(a)*y+cos(a)*x,z]
  const o=p(0,R*.994,base*.49+.12),radius=.61*s
  const tri=k=>o.map((x,i)=>x+radius*(u[i]*cos(k*PI/8)+v[i]*sin(k*PI/8)))
  g.face(Array.from({length:16},(_,k)=>tri(k)),j%2?'HoneyGlass':'JewelGlass','ffeab1')
  g.hoop(o,radius,.093*s,u,v,trim,'Stone',16)
  g.hoop(p(0,R*1.006,o[2]),radius*.8,.04*s,u,v,gold,'Metal',16)
  for(const k of [0,4])g.bar(tri(k),tri(k+8),.061*s,.064*s,gold,'Metal')
  const x=cos(a+PI/count)*R,y=sin(a+PI/count)*R
  g.band(x,y,.48,.14*s,base-.66,trim,'Stone',8)
  g.drum(x,y,base-.57,.145*s,.27*s,.31,trim,'Stone',8)
 }
 // Derivatives include the lean and the convexity of each copper gore.
 const profile=(a,t,pad=0)=>{
  const b=t*1.49,k=1+.013*(1-cos(a*count)),radius=1.046*R*cos(b)
  const d=radius*k+pad,z=base+rise*sin(b),x=lean*t*t*(3-2*t)
  const rate=radius*.013*count*sin(a*count)
  const nx=d*cos(a)+rate*sin(a),ny=d*sin(a)-rate*cos(a)
  const nz=(d*k*1.046*R*1.49*sin(b)-nx*6*lean*t*(1-t))/(rise*1.49*cos(b))
  return {p:[x+d*cos(a),d*sin(a),z],n:[nx,ny,nz]}
 }
 const rows=20,chart=[0]
 for(let j=0;j<rows;j++){
  const t=j/rows,b=(j+1)/rows
  chart.push(chart[j]+hypot(R*1.046*(cos(1.49*t)-cos(1.49*b)),rise*(sin(1.49*t)-sin(1.49*b)))/3.8)
  for(let i=0;i<N;i++){
   const corners=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]]
   const pts=corners.map(([k,v])=>profile(k*tau/N,v/rows))
   g.face(pts.map(p=>p.p),'Patina',Math.floor(i/6)%2?'e8fcff':'fff5da',
    corners.map(([k,v])=>[k/6,chart[v]]),pts.map(p=>p.n))
  }
 }
 for(let i=0;i<count;i++){
  const a=i*tau/count
  // A raised folded rib with darker shoulders and a polished crest.
  const spine=Array.from({length:rows+1},(_,j)=>{
   const t=j/rows,span=.018/(.46+.66*cos(t*1.49))
   return [[-1,-.028],[1,-.028],[1,.072],[0,.16],[-1,.072]].map(([u,v])=>profile(a+u*span,t,v*s).p)
  })
  // Tangent × radial points down. Reverse the section for an upward sweep.
  sweep(g,spine.map(q=>q.reverse()),gold,'Metal')
  const leaf=(x,y)=>profile(a+PI/count*(1+x),y,.055*s).p
  for(const side of [-1,1]){
   const points=[leaf(side*.95,.03),leaf(side*.42,.104),leaf(0,.236)]
   for(let j=1;j<points.length;j++)g.bar(points[j-1],points[j],.084*s,.099*s,gold,'Metal')
  }
  g.jewel(...leaf(0,.114),.17*s)
 }
 const z=base+rise*sin(1.49)
 g.drum(lean,0,z-.13,R*.157,R*.105,.34,gold,'Metal',16)
 g.band(lean,0,z+.2,.48*s,.57*s,trim,'Stone',12)
 g.drum(lean,0,z+.2+.56*s,.66*s,.16*s,.66*s,gold,'Metal',12)
 g.jewel(lean,0,z+.2+2*s,.72*s)
 g.hoop([lean,0,z+.2+2*s],1.07*s,.064*s,[1,0,0],[0,0,1],gold,'Metal')
 g.drum(lean,0,z+.2+2.98*s,.145*s,.012,.83*s,gold,'Metal',8)
}
module.exports={cupola}
