// Sweep a shutter (including its iron straps) up to first contact. Test
// neighbouring solids before the common plan bend, in hinge coordinates.
const kit=require('../models/local-meshes.json')
const rad=Math.PI/180
function shutters(plan,surfaces,components){
 const targets=[],leaves=[],limited=[]
 if(!components.some(o=>o.kind==="Shutter"))return limited
 for(let i=0;i<plan.length;i++){
  const [,part,x,y,z,a]=plan[i],{kind,id}=components[i]
  if(kind==='Shutter'){
   const left=id.endsWith('/L'),base=a+(left?128:52)
   if(Math.abs(base/90-Math.round(base/90))<1e-6)leaves.push({i,x,y,z,left,base,id})
   continue
  }
  if(!/^(Bridge|Oriel|Turret|ArchFrame|Doorway|RoundFrame|Post|Awning|Lantern|Wall|Brace|Knee|Corbel)/.test(kind))continue
  const mesh=surfaces[part]||kit[part],c=Math.cos(a*rad),s=Math.sin(a*rad)
  if(!mesh)continue
  const verts=mesh.verts.map(([u,v,w])=>[x+c*u-s*v,y+s*u+c*v,w+z])
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity]
  for(const p of verts)for(let k=0;k<3;k++){
   min[k]=Math.min(min[k],p[k]);max[k]=Math.max(max[k],p[k])
  }
  targets.push({min,max,verts,faces:mesh.faces})
 }
 const clip=(poly,k,bound,sign)=>{
  const out=[]
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],m=sign*(a[k]-bound),n=sign*(b[k]-bound)
   if(m>=0)out.push(a)
   if((m<0&&n>0)||(m>0&&n<0))out.push(a.map((v,j)=>v+(b[j]-v)*m/(m-n)))
  }
  return out
 }
 for(const {i,x,y,z,left,base,id} of leaves){
  const polys=[]
  for(const {min,max,verts,faces} of targets){
   if(x+.57<min[0]||x-.57>max[0]||y+.57<min[1]||y-.57>max[1]||z+1.264<min[2]||z-.004>max[2])continue
   for(const f of faces){
    if(f.every(i=>verts[i][2]<z-.004)||f.every(i=>verts[i][2]>z+1.264))continue
    const pts=clip(clip(f.map(i=>verts[i]),2,z-.004,1),2,z+1.264,-1)
    if(pts.length)polys.push(pts.map(([u,v])=>[u-x,v-y]))
   }
  }
  if(!polys.length)continue
  const angle=t=>base+(left?-t:180+t)
  function touches(t){
   const a=angle(t)*rad,c=Math.cos(a),s=Math.sin(a)
   return polys.some(poly=>{
    let q=poly.map(([u,v])=>[u*c+v*s,v*c-u*s])
    for(const [k,m,d] of [[0,.549,-1],[0,.012,1],[1,.055,-1],[1,-.055,1]]){
     q=clip(q,k,m,d)
     if(!q.length)return false
    }
    return true
   })
  }
  for(let t=0;t<=128;t+=2)if(touches(t)){
   const stop=Math.max(0,t-4)
   plan[i][5]=angle(stop);limited.push({id,degrees:stop});break
  }
 }
 return limited
}
module.exports={shutters}
