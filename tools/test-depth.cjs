// Sample the same camera stations as Plan Studio. Look through clear panes
// and test the nearest opaque hit against the next surface in front of us.
const assert=require('node:assert/strict')
const {Box3,Ray,Vector3}=require('three')
const {compile}=require('./plan.cjs')
const parts=require('../models/local-meshes.json')
const cameras=require('./detail-views.json')
const up=new Vector3(0,0,1)
const width=110,height=78
function inspect(doc,id){
 const [from,to,lens]=cameras[id],origin=new Vector3(...from)
 // The gate camera sits over eight metres from the entrance.
 const range=id==='CarvedGate'?10:7
 const forward=new Vector3(...to).sub(origin).normalize()
 const right=forward.clone().cross(up).normalize(),vertical=right.clone().cross(forward)
 const ray=new Ray(origin),p=new Vector3()
 const objects=[]
 for(const [,key,x,y,z,turn] of doc.plan){
  const m=doc.surfaces[key]||parts[key],at=new Vector3(x,y,z)
  const verts=m.verts.map(v=>new Vector3(...v).applyAxisAngle(up,turn*Math.PI/180).add(at))
  const box=new Box3().setFromPoints(verts)
  if(box.distanceToPoint(origin)>range)continue
  const tris=[]
  for(const [i,[a,b,c]] of m.faces.entries()){
   if(m.materials[i].includes('Glass'))continue
   tris.push({a:verts[a],b:verts[b],c:verts[c],tag:key+' / '+m.materials[i]+' '+i})
  }
  objects.push({box,tris})
 }
 let hits=0
 // Offset the sample lattice away from centre lines and shared edges.
 for(let i=0;i<width;i++)for(let j=0;j<height;j++){
  ray.direction.copy(forward)
   .addScaledVector(right,(i+.212-width/2)*36/lens/width)
   .addScaledVector(vertical,(j+.163-height/2)*36/lens/width).normalize()
  let best=Infinity,next=Infinity,first,second
  for(const {box,tris} of objects){
   if(!ray.intersectsBox(box))continue
   for(const {a,b,c,tag} of tris){
    if(!ray.intersectTriangle(a,b,c,true,p))continue
    const h=p.distanceTo(origin)
    if(h<best){next=best;best=h;second=first;first=tag}
    else if(h<next){next=h;second=tag}
   }
  }
  if(best>range)continue
  hits++
  assert(next-best>1e-5,id+' near-coincident surfaces at '+[i,j]+': '+first+' and '+second)
 }
 assert(hits>100,id+' has too few visible surfaces')
 return hits
}
let total=0
for(const [file,views] of [
 ['buildings/Belfry',['LibraryWing','LibraryReturn','LibraryOriel']],
 ['plans/Starfall',['GalleryLight','GalleryRail','GalleryHearth']],
 ['buildings/Starspire',['SouthGallery','CarvedGate','StarVault','TurretRoom','TurretArch']]
]){
 const doc=compile(require('../examples/'+file+'.json'))
 for(const id of views)total+=inspect(doc,id)
}
console.log(total,'visible surface samples checked in eleven close-ups')
