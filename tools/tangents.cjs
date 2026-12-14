// Blender's angle-weighted MikkTSpace accumulation can yield a zero
// tangent at acute corners of bends or gable cuts. At float32 precision
// cos(angle) rounds to 1. Recover only those corners from the triangle's
// position and UV gradients, keeping the original vertex and UV layout.
function repairTangents(glb){
 const end=20+glb.readUInt32LE(12)
 const {meshes,accessors,bufferViews}=JSON.parse(glb.subarray(20,end))
 const view=(id,size)=>{
  const a=accessors[id],b=bufferViews[a.bufferView]
  const width={5121:1,5123:2,5125:4,5126:4}[a.componentType]
  const offset=end+8+(b.byteOffset||0)+(a.byteOffset||0),stride=b.byteStride||size*width
  const start=i=>offset+i*stride
  return {count:a.count,index:i=>glb.readUIntLE(start(i),width),
   read:i=>Array.from({length:size},(_,j)=>glb.readFloatLE(start(i)+4*j)),
   write:(i,t)=>t.forEach((v,j)=>glb.writeFloatLE(v,start(i)+4*j))}
 }
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 const sub=(a,b,k=1)=>a.map((v,i)=>v-k*b[i])
 let repaired=0
 for(const mesh of meshes)for(const {attributes:a,indices} of mesh.primitives){
  if(a.TANGENT==null)continue
  const tangent=view(a.TANGENT,4),bad=new Set()
  for(let i=0;i<tangent.count;i++){
   const t=tangent.read(i)
   if(dot(t,t)<1e-10)bad.add(i)
  }
  if(!bad.size)continue
  const ids=view(indices,1),pos=view(a.POSITION,3),uv=view(a.TEXCOORD_0,2),normal=view(a.NORMAL,3)
  for(let k=0;k<ids.count&&bad.size;k+=3){
   const tri=[ids.index(k),ids.index(k+1),ids.index(k+2)]
   if(!tri.some(i=>bad.has(i)))continue
   const [x,y,z]=tri.map(pos.read),[a,b,c]=tri.map(uv.read)
   const [u,v]=sub(b,a),[w,h]=sub(c,a),det=u*h-v*w
   if(Math.abs(det)<1e-15)continue
   const q=sub(y,x),r=sub(z,x)
   const du=q.map((n,i)=>(n*h-r[i]*v)/det),dv=q.map((n,i)=>(r[i]*u-n*w)/det)
   for(const i of tri)if(bad.has(i)){
    const n=normal.read(i),t=sub(du,n,dot(du,n)),len=Math.hypot(...t)
    if(len<1e-10)continue
    const cross=n.map((_,j)=>n[(j+1)%3]*t[(j+2)%3]-n[(j+2)%3]*t[(j+1)%3])
    tangent.write(i,[...t.map(v=>v/len),dot(cross,dv)<0?-1:1])
    bad.delete(i);repaired++
   }
  }
  if(bad.size)throw Error('Degenerate UV field on '+mesh.name)
 }
 return repaired
}
module.exports={repairTangents}
