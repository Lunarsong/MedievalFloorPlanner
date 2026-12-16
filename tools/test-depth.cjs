// Sample the same camera stations as the building editor. Look through clear panes
// and test the nearest opaque hit against the next surface in front of us.
const assert=require('node:assert/strict')
const {Box3,Ray,Vector3}=require('three')
const {compile}=require('./plan.cjs')
const parts=require('../models/local-meshes.json')
const cameras=require('./detail-views.json')
const up=new Vector3(0,0,1)
const width=110,height=78
function inspect(doc,id,[from,to,lens]=cameras[id],range=id==='Dawngate'?24:id==='CarvedGate'?10:7){
 const origin=new Vector3(...from)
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
  // Smaller bounds keep a single distant ornament from forcing an
  // intersection against the thousands of faces in an entire vault.
  for(let i=0;i<tris.length;i+=96){
   const batch=tris.slice(i,i+96)
   const box=new Box3().setFromPoints(batch.flatMap(t=>[t.a,t.b,t.c]))
   objects.push({box,tris:batch})
  }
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
// Sweep the actual passage in the floor plane as well. A wall cap can
// coincide with a slab without interfering with waist-height navigation.
function thresholds(doc){
 const core=doc.levels[0].core
 const hit=new Vector3(),ray=new Ray(new Vector3(),new Vector3(0,0,-1))
 const floors=new Map()
 for(const [,key,x,y,z,a] of doc.plan){
  const m=doc.surfaces[key],offset=new Vector3(x,y,z)
  for(const [j,face] of m.faces.entries()){
   const h=z+m.verts[face[0]][2],f=Math.round(h/5)
   if(Math.abs(h-5*f)>.001||!face.every(i=>Math.abs(z+m.verts[i][2]-5*f)<.001))continue
   if(!floors.has(f))floors.set(f,[])
   const points=face.map(i=>new Vector3(...m.verts[i]).applyAxisAngle(up,a*Math.PI/180).add(offset))
   floors.get(f).push({points,mat:m.materials[j]})
  }
 }
 for(const {floor:f,lookout} of doc.decks)if(lookout!=null){
  const {center:[x,y],dx,dy,p}=core.lookouts[lookout]
  for(const u of [-.339,.022,.342])for(let v=p-.43;v<p+.85;v+=.071){
   ray.origin.set(core.at[0]+x-v*dx+u*dy,core.at[1]+y-v*dy-u*dx,f*5+.1)
   const hits=floors.get(f).filter(({points})=>ray.intersectTriangle(...points,true,hit))
   assert.deepEqual(hits.map(t=>t.mat),['Flags'],doc.recipe.name+' threshold '+[lookout,f,u,v])
  }
 }
}
thresholds(compile({...require('../examples/buildings/Moonwatch.json'),turretLevels:'full'}))
let total=0,viewsChecked=0
for(const [file,views] of [
 ['buildings/Dawngate',['Dawngate']],
 ['buildings/Belfry',['LibraryWing','LibraryReturn','LibraryOriel']],
 ['plans/Starfall',['GalleryLight','GalleryRail','GalleryHearth']],
 ['buildings/Moonwatch',['ReadingNook','HerbRoom','StarChart']],
 ['buildings/Starspire',['SouthGallery','CarvedGate','StarVault','TurretRoom','TurretArch','NorthStep','NorthJoin','NorthWeb']]
]){
 const doc=compile(require('../examples/'+file+'.json'))
 if(doc.levels[0].core?.lookouts?.length)thresholds(doc)
 for(const id of views){total+=inspect(doc,id);viewsChecked++}
}
// Inspect the exterior slab seams, carved passage and the inside of
// the upper wall immediately behind the projecting drums.
for(const [id,file,eye,look,lens,range] of [
 ['Beacon soffit','Dawngate',[3.1,-31,1.67],[3.13,-26,3.97],18,13],
 ['West arcade','Dawngate',[9,-26,1.78],[3.13,-26,4.12],21,13],
 ['East cupola','Dawngate',[12,-34,8.78],[16.93,-29.65,6.57],24,14],
 ['Gallery eaves','Dawngate',[4,-32,9.3],[3.12,-23,5.11],29,19],
 ['Gate archivolts','Dawngate',[10.5,-24,5],[12.4,-19,4.3],26,17],
 ['Gate soffit','Dawngate',[10,-18,1.68],[9,-18.5,5.5],18,14],
 ['Gate eaves','Dawngate',[24,-26,1.68],[16,-19,10],18,26],
 ['Gate beacon','Dawngate',[6,-25,11.3],[3.5,-18,11.5],26,16],
 ['Gate crossing','Dawngate',[8,-9,6.68],[2,-10,7.7],19,14],
 ['Gate profile','Dawngate',[-10,-12,11],[2,-10,11.7],27,18],
 ['Wheel petals','Refectory',[24,-49,12],[20,-36,11],26,20],
 ['Rose porch','Refectory',[21,-45,1.68],[20,-36,2.5],18,12],
 ['Wheel underside','Refectory',[16.65,-26.78,7.02],[20,-24.5,8.04],17,12],
 ['Enamel ribs','Refectory',[24.6,-24.7,10.02],[19.3,-20,16.1],17,18],
 ['Recessed order','Refectory',[24,-24,5.19],[32,-21,9.48],18,16],
 ['Lancets','Refectory',[19.54,-48,21.87],[20,-36,22.9],24,17],
 ['Candle wheel','OakHall',[18.48,-27.89,3.27],[20,-24.5,5.18],21,12],
 ['Star spring','Refectory',[16.57,-30.51,3.28],[21,-12,15.92],17,26],
 ['Oak aisle','OakHall',[20.265,-30.6,1.68],[20,-12,5.924],16,26],
 ['Aisle arch','Refectory',[18.11,-13.841,1.68],[20,-4,3.89],24,18],
 ['Lead spokes','ConcertHall',[16.24,-27.132,6.074],[17.48,-33.415,6.342],26,18],
 ['Vault spring','Refectory',[38,-15,15],[29,-18,13.5],20,20],
 ['Hall gable','Warden',[28,-57,18],[20,-36,16],29,28],
 ['Meeting stiles','Warden',[38,-15,15],[29,-18,13.5],20,20],
 ['Clock face','Zenith',[14,-29.3,55.22],[13,-21.5,56.235],23,17],
 ['Library pier','Zenith',[18.546,-8.661,6.68],[20.3,-8.74,6.315],26,8],
 ['Press pediment','Zenith',[18.57,-9.42,7.93],[20.3,-9.35,8.34],32,6],
 ['Stacked transom','Zenith',[15,-27,38],[13,-22,36.9],20,15],
 ['Tower light','Zenith',[14.3,-19.6,36.9],[13,-24,37.9],22,8],
 ['Astral ribs','Astrology',[21,-9,30],[15,-9.57,30.36],22,16],
 ['Lantern arcade','Astrology',[12,-19,27.1],[11,-15,27.34],22,12],
 ['Gate arch','Gate',[20,-36,1.68],[20,-26,3.62],30,14],
 ['Gate return','Gate',[28,-22,6.68],[28,-26,6.58],26,7],
 ['Gate drum','Gate',[33,-39,5.51],[29,-29,6.9],26,13],
 ['Keep front','Keep',[18,-44,12.5],[14,-24,15],24,27],
 ['Keep vent','Keep',[14.85,-27,34.61],[14,-22.41,33.87],30,10],
 ['Keep bell','Keep',[14.3,-20.72,46.87],[15.38,-14,46.92],31,12],
 ['Keep crown','Keep',[28.37,-24.95,42.42],[15,-14,38],25,31],
 ['Keep corbels','Keep',[29,-32,26],[24,-23,29],25,15],
 ['Gate lantern','Gate',[29.466,-36.73,1.675],[29.466,-33.18,3.1],29,7],
 ['Crowned sun','Emberhall',[18.514,-40.085,9.42],[20,-34,9.36],24,12],
 ['Crown opening','Emberhall',[33,-42,13.26],[29.5,-35,13.9],25,14],
 ['Shaft capital','Emberhall',[17.655,-36.245,3.116],[17.547,-34.192,3.692],23,6],
 ['Pendent lantern','Emberhall',[18.22,-25.431,5.552],[20,-28.984,6.119],25,8],
 ['Wheel and chain','Emberhall',[20,-32.55,4.195],[20,-29,5.62],29,7]
]){
 total+=inspect(compile(require('../examples/buildings/'+file+'.json')),id,[eye,look,lens],range)
 viewsChecked++
}
// Follow the inlaid path at walking height. Keep a lower, plain
// gabled hall in the sample to catch internal caps along the arch.
{
 const site=require('../examples/campuses/Gloamkeep.json')
 const link=site.links.find(l=>l.type==='path')
 const nodes=site.nodes.filter(n=>[link.from,link.to].includes(n.id)).map(n=>n.type!=='hall'?n:
  {...n,plan:{...n.plan,storeyHeight:10.8,portal:'plain',hallFront:'classic',vault:'none'}})
 const doc=compile({...site,nodes,links:[link],gardens:false,approach:0})
 for(const [id,eye,target,lens,range] of [
  ['Path compass',[-11.2,-16.6,1.68],[-12,-18,0],26,4],
  ['Path light',[-12.4,-19.5,1.68],[-13.84,-21,1.56],29,4],
  ['Door reveal',[-15.45,-20.21,1.668],[-16,-12,12.01],24,20]
 ]){
  total+=inspect(doc,id,[eye,target,lens],range)
  viewsChecked++
 }
}
// Inspect the shortest carved link with the actual end buildings in place.
// Grazing views catch doubled traceries and exposed landing edges.
{
 const site=require('../examples/campuses/Asterfell.json')
 const link=site.links.find(l=>l.from==='Elm'&&l.to==='Sentinel')
 const nodes=site.nodes.filter(n=>[link.from,link.to].includes(n.id))
 const doc=compile({...site,nodes,links:[link],gardens:false})
 for(const [id,eye,target] of [
  ['Transverse crown',[66.005,-35.03,11.68],[65,-33.89,14.35]],
  ['Window forks',[67.42,-33.514,11.68],[70.2,-36.6,12.04]],
  ['Arcade return',[67.31,-43.3,2.1],[68.31,-35,6.99]]
 ]){
  total+=inspect(doc,id,[eye,target,28],23)
  viewsChecked++
 }
}
console.log(total,'visible surface samples checked in',viewsChecked,'close-ups')
