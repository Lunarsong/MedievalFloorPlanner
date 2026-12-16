// Masonry has a repeat distance in metres. Project each triangle into its own
// tangent plane, keeping the first axis horizontal on slopes. This also works
// on nonplanar cliff quads and on tapered drums with varying cross sections.
const repeats={Limewash:3,RoyalSlate:3.7,Quarry:10,Limestone:10,Freestone:10,Stone:2.6,Earth:4.8,Fieldstone:3.6,Flags:3.1,Setts:3,Rubble:2.7,Slates:3.1,ClayTile:3,BlueTile:3}
// A curved roof is not developable. Preserve the direction and phase of
// the roof designer's continuous courses while fitting a rigid triangle
// at the requested texture scale. A new world origin per slope would
// make adjacent rows of slates change direction as the roof sweeps.
function courses(uv,p,unit,width=2.45){
 const delta=(a,b)=>a.map((v,i)=>v-b[i])
 const ab=delta(p[1],p[0]),ac=delta(p[2],p[0]),l=Math.hypot(...ab)
 if(l<1e-9)return uv
 const x=ab.reduce((v,w,i)=>v+w*ac[i],0)/l
 const y=Math.sqrt(Math.max(0,ac.reduce((v,w)=>v+w*w,0)-x*x))
 const guide=uv.map(([u,v])=>[u*width,v*2])
 const a=delta(guide[1],guide[0]),b=delta(guide[2],guide[0])
 const flat=[[0,0],[l,0],[x,a[0]*b[1]<a[1]*b[0]?-y:y]]
 const center=points=>[0,1].map(j=>points.reduce((v,q)=>v+q[j],0)/3)
 const c=center(flat),target=center(guide)
 let dot=0,cross=0
 for(let i=0;i<3;i++){
  const [u,v]=delta(flat[i],c),[s,t]=delta(guide[i],target)
  dot+=u*s+v*t;cross+=u*t-v*s
 }
 const theta=Math.atan2(cross,dot),cs=Math.cos(theta),sn=Math.sin(theta)
 return flat.map(q=>{
  const [u,v]=delta(q,c)
  return [(target[0]+cs*u-sn*v)/unit,(target[1]+sn*u+cs*v)/unit]
 })
}
function metric(m,canopy=false){
 for(let j=0;j<m.faces.length;j++){
  const unit=repeats[m.materials[j]]
  if(!unit)continue
  const smooth=m.smooth?.[m.faces[j][0]]
  // Preserve an explicit unrolled roof strip. Reprojecting each kink
  // independently would restart the shingle course halfway up the roof.
  if(smooth||m.materials[j].endsWith('Tile')||['RoyalSlate','Slates'].includes(m.materials[j])){
   const uv=m.uvs[j],p=m.faces[j].map(i=>m.verts[i])
   if(canopy){m.uvs[j]=courses(uv,p,unit);continue}
   if(uv.every(([u,v],i)=>{
    const k=(i+1)%3
    return Math.abs(Math.hypot(u-uv[k][0],v-uv[k][1])*unit-Math.hypot(...p[i].map((x,j)=>x-p[k][j])))<1e-7
   }))continue
   // Smooth vault webs arrive unrolled in metres. Swept stone ribs
   // share their shading but use the timber sweep's .75 × 2 m chart.
   // Keep its direction while fitting the inner and outer arc lengths.
   if(smooth){m.uvs[j]=courses(uv,p,unit,.75);continue}
  }
  const [i,k,l]=m.faces[j],a=m.verts[i],b=m.verts[k],c=m.verts[l]
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2]
  const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u,d=Math.hypot(nx,ny)
  if(d<1e-8){m.uvs[j]=[a,b,c].map(([x,y])=>[x/unit,y/unit]);continue}
  const h=Math.hypot(d,nz),rx=-ny/d,ry=nx/d
  m.uvs[j]=[a,b,c].map(([x,y,z])=>[(x*rx+y*ry)/unit,(z*d+(y*rx-x*ry)*nz)/h/unit])
 }
 return m
}
// Unfold the trapezoid on each side of a tapered spire. Matching widths
// at adjacent courses prevent the slate rows from restarting at a bend.
function spireUV(n,unit,r0,r1,dz,course){
 const u=r0*Math.sin(Math.PI/n)/unit,v=r1*Math.sin(Math.PI/n)/unit
 const high=course+Math.hypot((u-v)/Math.tan(Math.PI/n),dz/unit)
 return [[-u,course],[u,course],[v,high],[-v,high]]
}
module.exports={metric,repeats,spireUV}
