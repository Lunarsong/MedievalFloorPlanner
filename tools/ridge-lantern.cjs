// A roof lantern sits on the tiles and leaves the vault and walk below intact.
// Work in local coordinates so a link can instance one seat at several piers.
const {belfry}=require('./gate-front.cjs')
const {kit}=require('./college.cjs')
const {PI,cos,sin}=Math
const styles={classic:'Unbroken ridge',spire:'Open spire',copper:'Copper lantern'}

// Sample the actual triangulation, including the longitudinal sweep of a
// storybook roof. Ignore vertical rakes, the ridge cap and underside trim.
function sampler(mesh){
 const triangles=[]
 for(const [i,face] of mesh.faces.entries()){
  if(!['RoyalSlate','Slates','ClayTile','BlueTile'].includes(mesh.materials[i]))continue
  const [[x,y,z],b,c]=face.map(j=>mesh.verts[j])
  const u=b[0]-x,v=b[1]-y,s=c[0]-x,t=c[1]-y,det=u*t-s*v
  if(Math.abs(det)<1e-9)continue
  triangles.push((a,d)=>{
   const f=((a-x)*t-(d-y)*s)/det,h=(u*(d-y)-v*(a-x))/det
   return f>=-1e-6&&h>=-1e-6&&f+h<=1.000001?z+(b[2]-z)*f+(c[2]-z)*h:-Infinity
  })
 }
 return (x,y)=>triangles.reduce((z,fn)=>Math.max(z,fn(x,y)),-Infinity)
}
function lantern(K,roof,x,y,R,style,clearance){
 const {C,gold,trim}=K,n=32
 const at=(i,r,z)=>[r*cos(2*PI*i/n),r*sin(2*PI*i/n),z]
 const skirt=Array.from({length:n},(_,i)=>{
  const [a,b]=at(i,R)
  return [a,b,roof(x+a,y+b)-.067]
 })
 const top=Math.max(roof(x,y),...skirt.map(p=>p[2]))+clearance
 if(!Number.isFinite(top)||skirt.some(p=>!Number.isFinite(p[2])))return
 return K.shape(g=>{
  // The skirt is open below. The two pitched roof planes are continuous
  // underneath it. A small stepped drip hides the spring of the gallery.
  const lip=R*.085
  for(let i=0;i<n;i++){
   const a=skirt[i],b=skirt[(i+1)%n]
   g.face([a,b,at(i+1,R,top),at(i,R,top)],'Stone',trim)
   const point=(p,k,h)=>[p[0]*k,p[1]*k,p[2]+h]
   g.face([point(a,1.042,.013),point(b,1.042,.013),point(b,.997,lip+.08),point(a,.997,lip+.08)],'Metal',C.metal)
  }
  g.drum(0,0,top-.036,R,R*1.11,lip,trim,'Stone',n)
  g.band(0,0,top+lip-.036,1.12*R,lip,gold,'Metal',n)
  g.band(0,0,top+2*lip-.036,1.067*R,2.4*lip,C.edge,'Metal',n)
  for(let i=0;i<n;i+=2){
   const z=top+3.2*lip-.036
   g.face([at(i-.59,1.083*R,z),at(i,1.083*R,z-.92*lip),at(i+.59,1.083*R,z),at(i,1.083*R,z+.92*lip)],'Metal',gold)
  }
  g.drum(0,0,top+4.4*lip-.036,R*1.068,R*1.151,lip,trim,'Stone',n)
  g.band(0,0,top+5.4*lip-.036,R*1.16,lip*.66,gold,'Metal',n)
  belfry(g,K,0,0,top+6.06*lip-.036,R*1.052,style)
 })
}
function hall(r,region,folds,canopy){
 if(!canopy||r.type!=='hall'||!r.hallCrest||r.hallCrest==='classic'||r.bend||r.hearths.length||r.loft)return
 const ridge=folds.filter(f=>f.type==='ridge')
 if(!ridge.length||folds.length!==ridge.length)return
 const points=ridge.flatMap(f=>[f.start,f.end]),k=points.every(p=>p[0]===points[0][0])?1:0
 if(points.some(p=>p[1-k]!==points[0][1-k]))return
 const min=Math.min(...points.map(p=>p[k])),L=Math.max(...points.map(p=>p[k]))-min
 const full=new Set(region.cells.map(p=>p[1-k])).size*2
 if(L<14||full<10)return
 const center=points[0].slice(0,2)
 center[k]=min+L*(k?.625:.375)
 const [x,y]=center,R=Math.min(2.39,full*.107,L*.094)
 // Leave a clear slope above any roof windows.
 if(region.lights.some(l=>Math.hypot(2*l.x+1-x,-2*l.y-1-y)<R+3.1))return
 const K=kit({...r,palette:r.stone,sweep:r.curve})
 const m=lantern(K,sampler(canopy),x,y,R,r.hallCrest,1.07)
 if(m)m.verts=m.verts.map(([u,v,z])=>[u+x,v+y,z])
 return m
}
module.exports={styles,hall,sampler,lantern}
