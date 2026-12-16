// Make one variant per kit part and style, before bending. Keep source
// vertices immutable so undo and other plan instances can share the library.
const parts=require('../models/local-meshes.json')
const {make,merge,beam,post,frame}=require('./timber.cjs')
const {settings,catalogue}=require('./components.cjs')
const {windowBay,porch}=require('./fantasy.cjs')
const {dress}=require('./dress.cjs')
const caps=require('./caps.cjs')
const bays=new Set(['Knee','Wall','Brace','Hatch','Oriel','Window','Doorway','ArchFrame','RoundFrame'])
function resize(name,mesh,r,ends){
 const half=r.postWidth/200,stud=r.studWidth/200
 const span=name==='RoundFrame'?4:2
 if(name==='Post')return {...mesh,verts:mesh.verts.map(([x,y,z])=>[x*half/.115,y*half/.115,z])}
 const ref={Knee:.08,Wall:.075,Brace:.077}[name]
 const verts=mesh.verts.map(([x,y,z])=>{
  // Include bevels at the receiving post. Leave the opening and its
  // hardware alone. The smaller reveals keep their outside arris fixed.
  const d=Math.min(x,span-x)
  if(d>=.114999&&d<.145){
   const edge=ends[x<1?0:1]
   const limit=Math.max(.008,edge.postWidth/200-Math.abs(edge.postBend)*.01-.0005)
   const k=limit+(d-.115)*(.145-limit)/.03
   x=x<1?k:span-k
  }
  else if(ref&&Math.abs(Math.abs(x-1)-ref)<1e-6)x=1+Math.sign(x-1)*stud
  else if(ref&&Math.abs(x-1)<ref-.001)x=1+(x-1)*Math.min(1,stud/ref)
  if(name==='Oriel'&&y>.083&&z<=.9341)y=.083+(y-.083)*(r.sillDepth/100-.083)/.113
  return [x,y,z]
 })
 return {...mesh,verts}
}
// A projecting window has a shallow timber carcass. In a masonry wall
// return both jambs to the interior face and continue the stool over it.
function orielReveal(r){
 const K=require('./college.cjs').kit({palette:r.stone,sweep:0})
 return K.shape(g=>{
  const end=.44+r.sillDepth/100
  g.wall([[.058,0],[1.942,0],[1.942,.825],[.058,.825]],.077,.363)
  const board=(y,z,w,d,h,tint)=>g.bar([1-w/2,y,z],[1+w/2,y,z],d,h,tint)
  board((.089+end)/2,.86,1.712,end-.089,.097,'ca8958')
  board(end-.033,.922,1.735,.073,.032,'efb87e')
  board((.147+end)/2,.9195,1.69,end-.212,.029,'efb87e')
  for(const x of [.114,1.886]){
   g.box(x,.265,.006,.311,.439,r.storeyHeight-.018,K.trim)
   g.box(x,.255,.006,.381,.511,.412,'e7d2b0')
   g.box(x,.253,2.194,.358,.493,.134,'e7d2b0')
  }
  g.box(1,.275,2.269,1.515,.371,.166,K.trim)
  g.wall([[.23,2.421],[1.77,2.421],[1.77,2.8],[.23,2.8]],.078,.36)
 })
}
function ceiling(plan,surfaces,r,ids){
 // The top of each slab is a single board field. Replace the two short
 // built-in joists with continuous runs ending at the stair and flue voids.
 const tile=parts.PlankFloor
 const slab=Object.fromEntries(Object.entries(tile).map(([k,a])=>[k,a.slice(0,k==='verts'?8:12)]))
 if(r.ceiling==='lime')for(let i=0;i<2;i++){
  slab.materials[i]='Plaster';slab.tints[i]='fffdf6'
 }
 surfaces.PlankFloor=slab

 const decks=new Map()
 for(const [layer,part,x,y,z] of plan)if(z>0&&part==='PlankFloor'){
  // The gallery generates its own exposed joists along the span.
  if(require('./bridge.cjs').bridgeAt(r,x/2,-y/2-1)?.floor===Number(layer.slice(5)))continue
  if(!decks.has(layer))decks.set(layer,new Map())
  decks.get(layer).set([x,y].join(),[x,y,z])
 }
 for(const [group,tiles] of decks){
  const floor=group.slice(5)
  const members=new Map()
  function run(kind,x,y,z,len){
   const id=[kind,floor,x,y].join('/'),cfg=settings(r,id)
   const joist=kind==='Joist',d=.068+r.joistWidth*.004
   const top=z-(joist?.199:.198+d),bottom=top-(joist?d:cfg.girderWidth*.0068)
   const width=(joist?cfg.joistWidth:cfg.girderWidth)*.01
   const v=cfg.timberVariation*.01
   // Share equal runs unless their plan bends at different stations.
   const shape=[kind,len,width,cfg.beamBend,v,r.bend?x+'_'+y:''].join('/')
   const n=members.size
   const name=members.get(shape)||'Ceiling'+floor+(n?'_'+kind+n:'')
   members.set(shape,name)
   surfaces[name]??=make(g=>{
    // Automatic masonry runs sit wholly inside the painted boundary.
    // Bed both beam ends inside their reveals, clear of the outer face.
    const inset=r.stone?.014:0
    if(!cfg.beamBend&&!v){
     const h=(top+bottom)/2
     g.bar([inset,0,h],[len-inset,0,h],width,top-bottom,joist?'d59a70':'b98161')
     if(!joist)g.bar([inset,0,bottom],[len-inset,0,bottom],width*.77,.033,'dfa674')
    }else beam(g,inset,len-inset,0,bottom,top,width,cfg.beamBend/100,v,joist?'da9a70':'b98161',joist?'joist':'summer')
   })
   ids.push(id);plan.push([group,name,x,y,0,joist?90:0])
  }
  const at=(x,y)=>tiles.has([x,y].join())
  for(const [x,y,z] of tiles.values()){
   if(!at(x,y-2)){
    let b=y+2
    while(at(x,b))b+=2
    for(let a=x+.25;a<x+2;a+=.5)run('Joist',a,y,z,b-y)
   }
   if(!at(x-2,y)){
    let b=x+2
    while(at(b,y))b+=2
    run('Girder',x,y+1,z,b-x)
   }
  }
 }
}
function tone(hex,percent){
 return hex.match(/../g).map(s=>Math.min(255,Math.round(parseInt(s,16)*percent/100)).toString(16).padStart(2,'0')).join('')
}
function finish(recipe,plan,surfaces,ids,wall){
 ceiling(plan,surfaces,recipe,ids)
 const objects=catalogue(recipe,plan,ids),src={...parts,...surfaces}
 const site=(x,y,z)=>[x,y,z].map(v=>Math.round(v*1000)).join()
 const uprights=new Map()
 for(const [i,[,name,x,y,z]] of plan.entries())if(name==='Post')uprights.set(site(x,y,z),settings(recipe,objects[i].id))
 const sills=new Set()
 for(const e of wall)if(!e.f&&e.outer&&e.kind!=='door'){
  sills.add(site(...e.a,0));sills.add(site(...e.b,0))
 }
 const entries=new Set(wall.filter(e=>e.kind==='door'&&e.outer&&!e.skip).map(e=>[e.f,e.x,e.y,e.side].join('/')))
 const variants=new Map(),used=new Set()
 for(const [i,row] of plan.entries()){
  const {id,kind,fields}=objects[i],r=settings(recipe,id)
  const [,part,x,y,z,rot]=row
  const ends=bays.has(part)?[0,part==='RoundFrame'?4:2].map(d=>uprights.get(site(x+d*Math.cos(rot*Math.PI/180),y+d*Math.sin(rot*Math.PI/180),z))||recipe):[]
  const hand=r.timberVariation&&['Post','Wall','Brace','Knee'].includes(kind)?([...id].reduce((a,c)=>a+c.charCodeAt(0),0)%2?1:-1):1
  const onSill=(r.timberVariation||r.postBend)&&kind==='Post'&&z===0&&sills.has(site(x,y,z))
  const entry=['ArchFrame','RoundFrame','Doorway'].includes(kind)&&entries.has(id.slice(id.indexOf('/')+1))
  if(kind==='Doorway'&&!entry)objects[i].fields=['palette','shade']
  const key=[part,entry,onSill,...fields.map(k=>r[k]),hand,...ends.flatMap(e=>[e.postWidth,e.postBend])].join('|')
  if(variants.has(key)){row[1]=variants.get(key);continue}
  const name=used.has(part)?part+'@v'+variants.size:part
  variants.set(key,name);used.add(part);row[1]=name
  let m=src[part]
  const lancet=part==='Window'&&r.windowShape==='lancet'
  if(lancet){
   // The same pointed opening, reveal, glass and tracery as a tower bay.
   // Cut through the entire storey instead of stacking a light above it.
   const palette=({clay:'garnet',copper:'frost',natural:'ashlar',tudor:'ashlar'})[r.palette]||'midnight'
   const K=require('./college.cjs').kit({palette,sweep:0,glazing:r.glazing})
   m=K.shape(g=>g.lancet(1,-.082,0,1.89,r.storeyHeight-.2,.53,.79,Math.min(1.07,r.storeyHeight*.214),true,false,.164))
  }
  else if(part==='Window'&&r.windowShape!=='square')m=make(g=>windowBay(g,r,ends))
  else if(part==='Post'&&(r.timberVariation||r.postBend))m=make(g=>{
   // Continue the shaped post to the skirting on its inner face.
   // Rebate only the exterior foot hidden in the raised stone plinth.
   post(g,r,hand,0,0,0,r.storeyHeight-.2,r.postWidth/100,true,onSill)
  })
  else if(['Wall','Knee','Brace'].includes(part))m=make(g=>frame(g,part,r,hand))
  else if((part==='Post'||bays.has(part))&&(r.postWidth!==23||r.studWidth!==15||ends.some(e=>e.postWidth!==23||e.postBend)||part==='Oriel'&&r.sillDepth!==18))m=resize(part,m,r,ends)
  if(part==='UpperPanel'||part==='Clerestory')m=require('./height.cjs').upperBay(r,part==='Clerestory')
  if(r.storeyHeight>3&&(part==='Post'&&!r.timberVariation&&!r.postBend||part==='UpperPost')){
   const foot=part==='Post'?2.8:0
   const extra=make(g=>g.bar([0,0,foot],[0,0,foot+r.storeyHeight-3],r.postWidth/100,r.postWidth/100,'d99e6b'))
   m=foot?merge(m,extra):extra
  }
  if(!lancet&&['Window','Oriel','ArchFrame','RoundFrame','Sash'].includes(kind)){
   if(kind==='Oriel'){
    const cap=make(g=>{m=caps.oriel(m,g,r)})
    m=merge(m,cap)
    if(recipe.stone)m=merge(m,orielReveal(r))
   }
   const extra=make(g=>dress(g,kind,r,m))
   if(extra.faces.length)m=merge(m,extra)
  }
  if(entry&&r.porch!=='plain'&&!(kind==='RoundFrame'&&r.porch==='gable'))
   m=merge(m,make(g=>porch(g,r,kind==='RoundFrame')))
  const tudor=r.palette==='tudor',paint=['blue','clay','heather','copper'].includes(r.palette)
  const hues={Oak:'Chestnut',Rubble:'Fieldstone',Plaster:'Limewash'}
  if(r.ceiling==='lime'&&/^(?:Bressummer|Chimney\d+_Floor)\d+$/.test(name)){
   // Keep cut strips around projecting walls and flues in the same finish.
   for(const [i,f] of m.faces.entries()){
    if(m.materials[i]!=='Oak'||m.tints[i]!=='ffca90')continue
    const [a,b,c]=f.map(j=>m.verts[j])
    if(![a,b,c].every(v=>Math.abs((v[2]+.2)%r.storeyHeight)<1e-6))continue
    if((b[0]-a[0])*(c[1]-a[1])<(c[0]-a[0])*(b[1]-a[1])){
     m.materials[i]='Plaster';m.tints[i]='fffdf6'
    }
   }
  }
  if(kind==='Verge'){
   const deck=settings(recipe,id.replace(/^Verge/,'Canopy'))
   const cover=recipe.overrides[id]?.cover??deck.cover
   m=caps.applyFinish(m,{...r,trim:r.edgeTrim==='auto'?r.trim:r.edgeTrim,cover})
  }else if(m.materials.includes('Slates')||['Dormer','Oriel','TurretSpire','Canopy'].includes(kind)||kind==='Flashing'&&r.storybook&&['natural','tudor'].includes(r.palette))m=caps.applyFinish(m,r)
  if(tudor||paint){
   const tints=m.materials.map((mat,i)=>{
    const t=m.tints[i]
    if(mat==='Plaster')return tudor?'fffffc':r.palette==='heather'?'ffead6':r.palette==='copper'?'e3f8f2':'fffdf7'
    if(mat==='Oak'){
     const n=parseInt(t.slice(0,2),16)
     if(tudor)return n<190?'755b52':n<222?'967665':'aa8971'
     if(r.palette==='heather')return n<180?'584568':n<222?'976574':n<242?'c18e94':'fed7ac'
     if(r.palette==='copper')return n<180?'424250':n<222?'755153':n<242?'be8166':'f3c184'
     return n<170?'8d6671':n<205?'b58c78':n<232?'d6af97':n<245?'ebc38a':'ffe7b2'
    }

    if(paint&&mat==='Rubble')return 'faede3'
    if(paint&&mat==='Metal'&&t==='5f7889')return '384c72'
    return t
   })
   m={...m,tints,materials:m.materials.map(k=>paint?hues[k]||k:k)}
  }
  if(r.shade!==100)m={...m,tints:m.tints.map(c=>tone(c,r.shade))}
  // Project both faces of the wall from one datum, including the
  // triangles and short returns around every cutout. Keep the custom
  // unrolled timber and chimney charts intact.
  if(!recipe.stone&&m.materials.some(k=>k==='Plaster'||k==='Limewash')){
   const uv=m.uvs.slice()
   for(const [i,k] of m.materials.entries())if(['Plaster','Limewash','Stone'].includes(k)){
    const p=m.faces[i].map(j=>m.verts[j]),[a,b,c]=p
    const [x,y,z]=b.map((v,j)=>v-a[j]),[u,v,w]=c.map((v,j)=>v-a[j])
    const n=[y*w-z*v,z*u-x*w,x*v-y*u].map(Math.abs)
    const axis=n.indexOf(Math.max(...n)),scale=k==='Stone'?1.14:1.6
    uv[i]=p.map(([x,y,z])=>[axis===0?y/scale:x/scale,axis===2?y/scale:z/scale])
   }
   m={...m,uvs:uv}
  }
  if(m!==parts[name])surfaces[name]=m
 }
 return objects
}
module.exports={finish,tone}
