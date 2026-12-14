// A height-preserving shear of the entire plan. Shared 0.5 m stations make
// each strip affine. A wide floor, a tiny jamb and a clipped tile then follow
// exactly the same piecewise curve, even when their original edges differ.
const local=require('../models/local-meshes.json')
// Treat a cut within one millimetre as the original vertex, avoiding
// sub-pixel slivers with undefined single-precision MikkTSpace tangents.
const eps=.001
function path({recipe,cells}){
 const axis=recipe.bendAxis==='Y'?1:0
 const starts=cells.map(p=>axis?-2*p[1]-2:2*p[0])
 const min=Math.min(...starts),span=Math.max(...starts)+2-min
 const amount=span*recipe.bend/100
 const f=x=>{
  const u=(x-min)/span
  // Continue on a tangent through the overhangs and the street.
  return amount*4*(u<0?u:u>1?1-u:u*(1-u))
 }
 const shift=x=>{
  const k=Math.floor(x*2)/2
  return f(k)+(f(k+.5)-f(k))*(x-k)*2
 }
 function map(p,inverse=false){
  const q=[...p]
  q[1-axis]+=shift(q[axis])*(inverse?-1:1)
  return q
 }
 return {axis,map,shift}
}
function slice(poly,k,h){
 const a=[],b=[]
 for(let j=0;j<poly.length;j++){
  const p=poly[j],q=poly[(j+1)%poly.length],u=p[k]-h,v=q[k]-h
  if(u<=eps)a.push(p)
  if(u>=-eps)b.push(p)
  if(u< -eps&&v>eps||v< -eps&&u>eps){
   const n=p.map((x,l)=>x+(q[l]-x)*u/(u-v))
   n[k]=h;a.push(n);b.push(n)
  }
 }
 return [a,b]
}
function bake(mesh,axis,shift,x,y,rot,wallplate){
 const snap=v=>Math.round(v*1e12)/1e12
 const c=snap(Math.cos(rot*Math.PI/180)),s=snap(Math.sin(rot*Math.PI/180))
 const p0=axis?y:x
 const [u,v]=axis?[s,c]:[c,-s],a=axis?c:s,b=axis?-s:c
 const out={verts:[],faces:[],uvs:[],materials:[],tints:[]}
 const off=shift(p0)
 const emit=(poly,i)=>{
  const start=out.verts.length
  for(const [X,Y,Z,,,k,nx,ny,nz] of poly){
   const d=shift(k)-off
   if(nx!==undefined){
    // Transform interpolated normals by the inverse transpose of the
    // local shear. Average across the two strips meeting at a station.
    const slope=(shift(k+.25)-shift(k-.25))*2
    const m=(nx*a+ny*b)*slope
    const normal=[nx-u*m,ny-v*m,nz]
    const len=Math.hypot(...normal)
    out.smooth??={}
    out.smooth[out.verts.length]=normal.map(t=>t/len)
   }
   out.verts.push([X+a*d,Y+b*d,Z])
  }
  for(let j=1;j+1<poly.length;j++){
   const ids=[0,j,j+1],uv=ids.map(n=>{
    if(mesh.materials[i]!=='Boards')return poly[n].slice(3,5)
    // Cut the deck to the curved footprint. Straight planks run through
    // every bay, hearth edge and projecting return on the same grid.
    const [X,Y]=out.verts[start+n]
    return [-(y+s*X+c*Y+(axis?0:off))/2,(x+c*X-s*Y+(axis?off:0))/2]
   })
   const [[X,Y],[U,V],[P,Q]]=uv
   if(Math.abs((U-X)*(Q-Y)-(V-Y)*(P-X))<1e-12)continue
   out.uvs.push(uv);out.faces.push(ids.map(n=>start+n))
   out.materials.push(mesh.materials[i]);out.tints.push(mesh.tints[i])
  }
 }
 // A wall plate consists solely of planar sweep quads. Cut those before
 // introducing diagonals. Cutting each triangle first creates hairline
 // wedges at mitres that have zero angle in single-precision tangent space.
 for(let i=0;i<mesh.faces.length;i+=wallplate?2:1){
  const indices=wallplate?[...mesh.faces[i],mesh.faces[i+1][2]]:mesh.faces[i]
  let p=indices.map((j,k)=>{
   const q=mesh.verts[j],uv=k===3?mesh.uvs[i+1][2]:mesh.uvs[i][k]
   const point=[...q,...uv,p0+u*q[0]+v*q[1]]
   if(mesh.smooth?.[j])point.push(...mesh.smooth[j])
   return point
  })
  const stations=p.map(q=>q[5]),end=Math.max(...stations)-eps
  for(let k=Math.floor(2*(Math.min(...stations)+eps))+1;k/2<end;k++){
   const [left,right]=slice(p,5,k/2)
   emit(left,i);p=right
  }
  emit(p,i)
 }
 return out
}
function bend(doc){
 if(!doc.recipe.bend)return doc
 const {axis,map,shift}=path(doc),surfaces={}
 const plan=doc.plan.map(([group,part,x,y,z,rot])=>{
  const original=doc.surfaces[part],mesh=original||local[part]
  const key=!doc.recipe.stone&&!local[part.split('@')[0]]?part:part+'@'+[axis?y:x,rot].join('_')
  if(!surfaces[key])surfaces[key]=bake(mesh,axis,shift,x,y,rot,/^Wallplate\d+$/.test(part))
  return [group,key,...map([x,y,z]),rot]
 })
 const folds=doc.folds.map(f=>({...f,start:map(f.start),end:map(f.end)}))
 const views=doc.views.map(v=>({...v,eye:map(v.eye),target:map(v.target),
   hinges:v.hinges.map(h=>({...h,pivot:map(h.pivot)}))}))
 const stacks=doc.stacks.map(st=>({...st,
  fire:st.fire.map(f=>({...f,light:map(f.light),eye:map(f.eye),target:map(f.target)})),
  passages:st.passages.map(h=>({...h,from:map(h.from),to:map(h.to),route:h.route.map(p=>map(p))}))}))
 const bent={...doc,surfaces,plan,folds,views,stacks}
 // Walking uses the undeformed floor chart. Keep it out of JSON and assets.
 Object.defineProperty(bent,'navigation',{value:doc})
 return bent
}
module.exports={bend,path}
