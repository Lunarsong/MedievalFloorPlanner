// Z-up vertices, per-corner UVs, material names and colour tints. Winding faces outside.
function geometry(res){
 let mesh
 function use(name){mesh=res[name]={verts:[],faces:[],uvs:[],materials:[],tints:[]}}
 const sub=(a,b)=>a.map((v,i)=>v-b[i])
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
 const unit=v=>v.map(c=>c/Math.hypot(...v))
 const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d]
 function face(pts,material,tint,uv,normals){
  const idx=mesh.verts.length
  if(!uv){
   const u=unit(sub(pts[1],pts[0])),n=unit(cross(u,sub(pts.at(-1),pts[0]))),v=cross(n,u)
   uv=pts.map(a=>[dot(a,v)/.75,dot(a,u)/2])
  }
  // Faces with a continuous curved chart may supply analytic normals.
  // Store only those vertices. A corner shared by two ribs stays sharp.
  if(normals){
   mesh.smooth??={}
   normals.forEach((n,i)=>mesh.smooth[idx+i]=unit(n))
  }
  mesh.verts.push(...pts)
  for(let k=1;k<pts.length-1;k++){
   mesh.faces.push([idx,idx+k,idx+k+1]);mesh.uvs.push([uv[0],uv[k],uv[k+1]])
   mesh.tints.push(tint);mesh.materials.push(material)
  }
 }
 function loft(a,b,material,tint,cap=true){
  if(cap&&a.length===9){
   // The folded metal has a concave underside. Split its two flanges explicitly.
   for(const tri of [[0,1,8],[1,2,8],[2,5,8],[2,3,4],[2,4,5],[8,5,6],[8,6,7]]){
    face(tri.map(i=>a[i]).reverse(),material,tint)
    face(tri.map(i=>b[i]),material,tint)
   }
  }else if(cap){face(a.slice().reverse(),material,tint);face(b,material,tint)}
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length
   // Walk the long edge first so the grain runs down the timber.
   face([a[j],b[j],b[i],a[i]],material,tint)
  }
 }
 const oak='d99965', beam='b87e52', tile='839ab8', lead='5f7889'
 function bar(a,b,width,depth,tint=oak,material='Oak'){
  const dir=unit(sub(b,a)),u=unit(cross(dir,Math.abs(dir[2])>.96?[0,1,0]:[0,0,1])),v=cross(dir,u)
  const rect=o=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>o.map((h,j)=>h+s*width*u[j]/2+t*depth*v[j]/2))
  loft(rect(a),rect(b),material,tint)
 }
 return {use,face,bar,loft,oak,beam,tile,lead}
}
module.exports={geometry}
