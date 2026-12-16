// Campus coordinates are metres east and north, relative to a common datum.
// A link owns two ports. Its direction, clear span and bay spacing are derived.
const {assembly}=require('./assembly.cjs')
const {toPlan,size,types,lanternGate,gateDrums}=require('./masonry.cjs')
const {vault}=require('./campus-vault.cjs')
const procession=require('./procession.cjs')
const courtWork=require('./court.cjs')
const arcades=require('./arcades.cjs')
const {palettes}=require('./college.cjs')
const approachView=r=>r.approach===0?1:r.approachStyle==='processional'?-13:-10
const lanterns=require('./ridge-lantern.cjs')
const ways=['wing','wall','bridge','arcade','path']
const between=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
// The stair/port axis stays put when a wing moves the bounding box.
const centre=(o,k)=>o.at[k]+(o.delta?.[k]||0)
const radius=(o,k)=>(o.extent||o.half)[k]
const overlaps=(a,b,margin=0)=>[0,1].every(k=>Math.abs(centre(a,k)-centre(b,k))<radius(a,k)+radius(b,k)+margin)
// Authoring data is always a building recipe. Only link openings,
// abutments and the side facing the court come from the layout.
function designFor(site,b,center){

 const [x,y]=b.at
 const seed=b.plan||toPlan({name:b.id,type:b.type,floors:b.levels,palette:site.palette,
  sweep:site.sweep,fortified:!!site.fortified,rooms:b.rooms===undefined?{}:b.rooms,
  facing:[x<=center[0]?1:-1,y<center[1]?1:-1],phase:Math.abs(x+y)%5 ,...b.style})
 const ports=[...b.ports],abutments=[...b.abutments]
 if(!seed.stone&&!ports.length)return seed
 const r={...seed,ports,abutments}
 if(!r.stone)check(!r.bend&&r.storeyHeight===5,'A raised crossing needs a straight plan with 5 m storeys.')
 return require('./plan.cjs').solve(r).recipe
}
function plot(input){
 check(input&&Array.isArray(input.rows)&&!input.kind,'Choose a grid plan recipe.')
 const {cells,recipe,doors,levels}=require('./plan.cjs').solve(input)
 const project=require('./bend.cjs').path({cells,recipe})
 const points=cells.flatMap(([x,y])=>[[x,y],[x+1,y],[x,y+1],[x+1,y+1]].map(([i,j])=>project.map([2*i,-2*j])))
 const core=levels[0].core
 if(core?.gallery)for(const [x,y] of core.gallery.polygon)points.push([core.at[0]+x,core.at[1]+y])
 if(core?.turret){
  const {dx,dy}=core.turret
  for(const k of [-3,3])points.push([core.at[0]+dx*(core.R+9)+dy*k,core.at[1]+dy*(core.R+9)-dx*k])
 }
 const min=[0,1].map(i=>Math.min(...points.map(p=>p[i]))),max=[0,1].map(i=>Math.max(...points.map(p=>p[i])))
 const origin=levels[0].core?.at||min.map((v,i)=>(max[i]+v)/2)
 const extent=min.map((v,i)=>(max[i]-v)/2+(recipe.stone?0:2))
 const delta=min.map((v,i)=>(max[i]+v)/2-origin[i])
 const half=levels[0].core?.half||extent
 const offset=origin.map(v=>-v)
 const entries=doors.map(e=>({side:['S','E','N','W'].indexOf(e.side),center:project.map(e.center).map((v,i)=>v+offset[i])}))
 return {half,extent,delta,offset,entries,levelsSolved:levels}
}
function replaceDesign(site,id,design){
 const r=structuredClone(site),i=r.nodes.findIndex(b=>b.id===id)
 check(i>=0,'That site has been removed.')
 const {at}=r.nodes[i]
 if(design.kind==='building')design=toPlan(design)
 const {ports,abutments,...plan}=design
 plot(plan)
 r.nodes[i]={id,at,type:plan.stone&&plan.type!=='plain'?plan.type:'plan',levels:plan.floors||1,plan}
 if(plan.stone)r.nodes[i].rooms=plan.rooms||{}
 return r
}
// Local reservations used both by automatic spacing and by manual
// placement. Only the projecting parts need extra clearance.
function projectionsFor(spec){
 if(!spec.recipe.stone)return []
 const parts=[]
 const porch=lanternGate(spec)
 if(porch){
  const court=require('./gate-court.cjs').order(porch,spec.recipe.gateCourt)
  const reach=court?8:3,width=Math.max(porch.x+porch.radius*1.2,court?court.x+2.44:0)
  parts.push({name:' lantern gate',offset:[0,-porch.depth-reach],half:[width,reach],porch:true,court})
 }
 for(const {x,y,r} of gateDrums(spec)){
  // Include the coping, eaves and lamp, excluding the flying flag.
  parts.push({name:x<0?' west drum':' east drum',offset:[x,y-.12],half:[r+1.08,r+1.21],drum:true})
 }
 for(const q of spec.levels[0].core?.lookouts||[]){
  const half=q.center.map((v,k)=>Math.max(...q.polygon.map(pt=>Math.abs(pt[k]-v)))+.35)
  parts.push({name:' '+q.side+' turret',offset:q.center,half})
 }
 return parts
}
const projectPart=(at,p)=>({at:at.map((v,i)=>v+p.offset[i]),half:p.half})
// Saving one island and sending it to Layout must yield the same recipe.
function individualPlan(b,i){
 const plan={...b.recipe,name:b.recipe.name.slice(0,51)+' '+(i+1)}
 delete plan.ports;delete plan.abutments
 const ids=new Set([...b.components.map(c=>c.id),...b.folds.map(f=>f.ridgeId)])
 plan.overrides=Object.fromEntries(Object.entries(plan.overrides).filter(([key])=>ids.has(key)))
 return plan
}
// Transfer a painted drawing as editable plans, preserving its centre offsets
// wherever the site grid and the clearance used by Layout permit them.
function siteFromPlots(buildings){
 const {name,stone}=buildings[0].recipe
 const site={version:1,kind:'campus',name,palette:stone||'midnight',sweep:60,gardens:false,approach:0,nodes:[],links:[]}
 const profiles=buildings.map(b=>plot(b.recipe))
 const placed=[],reserved=[]
 let adjusted=false
 for(const [i,b] of buildings.entries()){
  const id='Building'+(i+1),plan=individualPlan(b,i)
  const target=profiles[i].offset.map((v,k)=>profiles[0].offset[k]-v)
  const snap=target.map(v=>2*Math.round(v/2))
  const block={...profiles[i],at:snap},parts=projectionsFor(b)
  // Search the closest free grid position. Prefer the original row or
  // column when moving a close neighbour to make room for roofs and links.
  const fits=()=>placed.every(o=>!overlaps(o,block,3))&&reserved.every(o=>!overlaps(o,block))&&
   parts.every(p=>{
    const room=projectPart(block.at,p)
    return placed.every(o=>!overlaps(o,room))&&reserved.every(o=>!overlaps(o,room))
   })
  for(let d=2;!fits()&&d<=240;d+=2){
   const candidates=[]
   for(let dx=-d;dx<=d;dx+=2)for(const dy of [d-Math.abs(dx),Math.abs(dx)-d]){
    const at=[snap[0]+dx,snap[1]+dy]
    if(at.every(v=>Math.abs(v)<=200))candidates.push(at)
   }
   candidates.sort((a,b)=>b[0]*target[0]+b[1]*target[1]-a[0]*target[0]-a[1]*target[1])
   for(block.at of candidates)if(fits())break
  }
  check(fits(),'Leave more space around '+id+'.')
  const at=block.at
  if(at.some((v,k)=>Math.abs(v-target[k])>.001))adjusted=true
  placed.push(block)
  reserved.push(...parts.map(p=>projectPart(at,p)))
  const node={id,at,plan,type:plan.stone&&plan.type!=='plain'?plan.type:'plan',levels:plan.floors}
  if(plan.stone)node.rooms=plan.rooms
  site.nodes.push(node)
 }
 layout(site)
 return {site,adjusted}
}
function layout(input){
 check(input?.kind==='campus'&&input.version===1,'Expected a version 1 campus recipe.')
 const recipe=JSON.parse(JSON.stringify(input))
 const {nodes,links,name,palette,sweep,gardens}=recipe
 check(typeof name==='string'&&name.trim()&&name.length<=64,'Choose a name up to 64 characters.')
 check(typeof palette==='string'&&Object.hasOwn(palettes,palette)&&between(sweep,0,100)&&typeof gardens==='boolean','Check the palette, sweep and gardens.')
 check(Array.isArray(nodes)&&between(nodes.length,1,48)&&Array.isArray(links)&&links.length<=96,'Use 1–48 buildings and up to 96 connections.')
 check([0,4,6,8].includes(recipe.approach??4),'Choose no approach or a bridge of 4, 6 or 8 spans.')
 check(recipe.gardenStyle===undefined||['classic','orchard'].includes(recipe.gardenStyle),'Choose a garden style.')
 check(recipe.courtStyle===undefined||typeof recipe.courtStyle==='string'&&Object.hasOwn(courtWork.styles,recipe.courtStyle),'Choose an available courtyard style.')
 check(recipe.approachStyle===undefined||['solid','processional'].includes(recipe.approachStyle),'Choose a solid or processional bridge parapet.')
 const blocks=[],paths=[],ids=new Map()
 for(const n of nodes){
  check(n&&typeof n.id==='string'&&/^[a-zA-Z][a-zA-Z0-9_-]{0,31}$/.test(n.id)&&!ids.has(n.id),'Use distinct building IDs starting with a letter.')
  check((types.includes(n.type)||n.type==='plan')&&Array.isArray(n.at)&&n.at.length===2&&n.at.every(v=>between(v,-200,200)&&v%2===0),n.id+' needs a building type and a position on the 2 m grid.')
  if(n.type==='plan')check(n.plan,'Choose a plan for '+n.id+'.')
  const seed=n.plan||toPlan({name:n.id,type:n.type,floors:n.levels,palette,rooms:n.rooms??{},sweep,...n.style})
  if(n.rooms===null)throw Error('Choose valid rooms for '+n.id+'.')
  const site=plot(seed)
  if(n.style)check(Object.keys(n.style).every(k=>['name','facing','phase','cover','trim','trimWidth','ridgeWidth','carving','shade','glazing','overrides','palette','sweep','fortified','hallUse','hallLight','ribFinish','hallGable','hallCrest','wingWindows','wingFit','hallFront','gateFront','gateCourt','crownStyle','keepRoof','turretRooms',...Object.keys(require('./tower-profile.cjs').options)].includes(k)),'Invalid building style.')
  n.levels=seed.floors||1
  check(between(n.levels,1,12),n.id+' needs a valid storey count.')
  const b={...n,...site,ports:new Set(),abutments:new Set()}
  for(const a of blocks)check(!overlaps(a,b,3),a.id+' and '+b.id+' need more space.')
  blocks.push(b);ids.set(n.id,b)
 }
 for(const l of links){
  check(l&&ways.includes(l.type)&&ids.has(l.from)&&ids.has(l.to)&&l.from!==l.to,'Choose two different buildings and a connection type.')
  let a=ids.get(l.from),b=ids.get(l.to)
  const k=+(a.at[0]===b.at[0]),t=1-k
  check(a.at[t]===b.at[t],'Connections need buildings in one row or column.')
  if(a.at[k]>b.at[k])[a,b]=[b,a]
  const {type}=l,bridge=type==='bridge',wing=type==='wing',wall=type==='wall'
  const pathStyle=l.pathStyle===undefined?'plain':l.pathStyle
  check(pathStyle==='plain'||type==='path'&&typeof pathStyle==='string'&&Object.hasOwn(procession.pathStyles,pathStyle),
   'Choose an available paving style on a ground path.')
  const arcadeStyle=l.arcadeStyle===undefined?'plain':l.arcadeStyle
  check(arcadeStyle==='plain'||arcadeStyle==='carved'&&(bridge||type==='arcade')||arcadeStyle==='viaduct'&&bridge,
   'Use carved stone for a cloister or skybridge. A viaduct needs a skybridge.')
  if(l.lantern!==undefined)check((bridge||wing)&&typeof l.lantern==='string'&&Object.hasOwn(lanterns.styles,l.lantern),'Choose a roof lantern for a wing or skybridge.')
  if(!bridge&&!wing)l.levels=1
  const floor=bridge?l.levels:wall?1:0,count=wing?l.levels:1
  const max=Math.min(a.levels,b.levels)
  check(between(l.levels,1,12)&&floor+count<=max,a.id+' to '+b.id+' needs a lower link or taller buildings.')
  for(const [o,s] of [[a,k+1],[b,(k+3)%4]]){
   check(!o.ports.has(s+'-used'),o.id+' already has a link on this side.')
   o.ports.add(s+'-used')
   if(type==='path'&&o.plan&&!o.plan.stone){o.ports.delete(s+'-used');continue}
   check(!o.plan?.bend,'Choose a straight plan for this crossing.')
   if(floor+count>1)check((o.plan?.storeyHeight??5)===5,'A raised crossing needs 5 m storeys.')
   if(!wall&&type!=='path')o.abutments.add(s+'-'+(floor+count))
   for(let i=floor;i<floor+count;i++)o.ports.add(s+'-'+i)
  }
  // A paved walk runs to an existing threshold, clear of its step.
  function span(o,side,sign){
   if(type!=='path'||!o.plan||o.plan.stone){
    const {contact}=require('./masonry.cjs')
    const seats=Array.from({length:count},(_,i)=>contact(o.levelsSolved,side,floor+i))
    check(seats.every(q=>q.fits&&q.distance===seats[0].distance),o.id+' needs a centred wall at every linked floor.')
    // A clear upper landing can sit behind a lower wing. Only a
    // viaduct needs to carry its end piers down through the entire site.
    if(arcadeStyle==='viaduct')for(let f=0;f<floor;f++){
     const blocked=o.levelsSolved[f].cells.some(([i,j])=>{
      const p=[i*2+1+o.offset[0],-j*2-1+o.offset[1]]
      // Test the full 2 m cell against the outer edge of the capital.
      return Math.abs(p[t])<2.553+1&&sign*p[k]+1>seats[0].distance+.001
     })
     check(!blocked,o.id+' projects into the viaduct on level '+f+'. Set back the lower wall or use a clear span.')
    }
    return seats[0].distance
   }
   const door=o.entries.find(d=>d.side===side&&Math.abs(d.center[t])<.01&&Math.abs(d.center[k]*sign-o.half[k]+2)<.01)
   check(door,'Place a centred ground door on the facing wall of '+o.id+'.')
   return door.center[k]*sign+1.1
  }
  const start=a.at[k]+span(a,k+1,1),end=b.at[k]-span(b,(k+3)%4,-1),L=end-start
  check(L>=4,'Leave 4 m clear for the connection.')
  const at=a.at.slice(),half=[wing?3.35:2.24,wing?3.35:2.24]
  at[k]=(start+end)/2;half[k]=L/2
  if(arcadeStyle!=='plain')half[t]=3.26
  const path={at,half,k,L,type,floor,count,arcadeStyle,id:a.id+'~'+b.id}
  if(l.lantern)path.lantern=l.lantern
  if(type==='path'){
   // A door can be recessed behind a wing. Set the lamps out from
   // the plot boundaries, while the paving runs all the way to the step.
   const lo=Math.max(start,centre(a,k)+radius(a,k)),hi=Math.min(end,centre(b,k)-radius(b,k))
   path.pathStyle=pathStyle
   path.posts=pathStyle==='lantern'?procession.pathLights(lo,hi):[]
  }
  for(const o of [...blocks,...paths])if(o!==a&&o!==b)check(!overlaps(o,path),path.id+' would intersect '+o.id+'.')
  paths.push(path)
 }
 const lo=[0,1].map(k=>Math.min(...blocks.map(n=>centre(n,k)-radius(n,k)))-9)
 const hi=[0,1].map(k=>Math.max(...blocks.map(n=>centre(n,k)+radius(n,k)))+9)
 const center=lo.map((v,i)=>(v+hi[i])/2)
 // The side chosen for a turret depends on the finished links. Check
 // each projecting room separately so a clear corner can still be used.
 const projections=[]
 for(const b of blocks){
  delete b.levelsSolved
  b.design=designFor(recipe,b,center)
  if(!b.design.stone)continue
  const flanking=b.design.type==='gate'&&(b.design.fortified||b.design.gateFront==='lantern')
  if(!flanking&&b.design.cluster==='none')continue
  for(const p of projectionsFor(require('./plan.cjs').solve(b.design))){
   const room={id:b.id+p.name,...projectPart(b.at,p)}
   const remedy=p.porch?'choose the classic gate front':p.drum?'switch off Fortified stonework':'reduce the cluster'
   for(const o of [...blocks,...projections,...paths])if(o!==b&&(p.porch||p.drum||!o.id.split('~').includes(b.id)))
    check(!overlaps(room,o),room.id+' is too close to '+o.id+'. Move a building or '+remedy+'.')
   if(p.court)lo[1]=Math.min(lo[1],room.at[1]-room.half[1]-2)
   projections.push(room)
  }
 }
 center[1]=(lo[1]+hi[1])/2
 return {recipe,blocks,paths,lo,hi,center,projections}
}
function compileCampus(input){
 const site=layout(input)
 const {recipe,blocks,paths,lo,hi,center,projections}=site
 const out=assembly(recipe)
 const {plan,surfaces,components,decks,wells,rooms,lamps,K,deck,put}=out
 const span=lo.map((v,i)=>hi[i]-v)
 out.group('Site')
 // A stair turret off to one side can extend past the gate. Test
 // the approach itself, keeping the causeway aligned to its arch.
 const gate=blocks.find(n=>{
  if(n.type!=='gate'||n.ports.has('0-used'))return false
  const south=centre(n,1)-radius(n,1),depth=south-lo[1]
  const approach={at:[n.at[0],south-depth/2],half:[4,depth/2]}
  return ![...blocks,...paths].some(o=>o!==n&&o.type!=='bridge'&&overlaps(o,approach))
 })
 put('Island','Cliff',...center,0,0,()=>K.island(span[0]/2,span[1]/2,gate?gate.at[0]-center[0]:null))
 if(gate&&recipe.approach!==0){
  const start=lo[1]+1,apron=centre(gate,1)-radius(gate,1)-start
  put('Island','Viaduct',gate.at[0],start,0,0,()=>K.causeway(recipe.approach,apron))
 }
 const pools=new Map(),plots=[]
 let court=null
 for(const b of blocks){
  const r=b.design,grid=!r.stone
  const style=JSON.stringify([r.stone,r.palette,r.curve,r.cover,r.trim,r.trimWidth,r.ridgeWidth,r.carving,r.glazing,r.pitch,r.portal])
  if(!pools.has(style))pools.set(style,{pool:{},suffix:pools.size?'@style'+pools.size:''})
  const {pool,suffix}=pools.get(style)
  const d=require('./plan.cjs').compile(r,pool)
  if(b===gate)court=courtWork.fit(site,gate,d.wall,overlaps)
  const [dx,dy]=b.at.map((v,i)=>v+(b.offset?.[i]||0)),dz=grid&&!r.ports?.length?.30:0
  const shift=([x,y,...rest])=>[x+dx,y+dy,...rest]
  for(const [i,[group,key,x,y,z,turn]] of d.plan.entries()){
   if(group==='Street')continue
   const layer=group.replace(/^Floor/,'Deck')
   const shared=pool[key]===d.surfaces[key]
   const name=key+(grid||d.outline==='grid'?'@site'+b.id:shared?suffix:'@building'+b.id)
   surfaces[name]??=d.surfaces[key]||require('../models/local-meshes.json')[key]
   const c=d.components[i]
   const swing=c.hinge?.swing??(grid&&/Door$/.test(c.kind)?90:0)
   plan.push([layer,name,x+dx,y+dy,z+dz,turn+swing])
   components.push({...c,layer,id:b.id+'/'+c.id,...(c.hinge?{hinge:{...c.hinge,pivot:[x+dx,y+dy,z+dz]}}:{})})
  }
  if(grid||d.outline==='grid')plots.push({b,d,dx,dy,dz})
  for(const [from,to] of [[d.decks,decks],[d.wells,wells],[d.rooms,rooms]])
   for(const item of from||[])to.push({...item,id:b.id,at:shift(item.at)})
  for(const lamp of d.lamps||[])lamps.push(shift(lamp))
 }
 for(const link of paths){
  const {at:[x,y],half,k,L,type,floor,count,id,arcadeStyle}=link
  out.group(id)
  if(type==='path'){
   procession.path(out,link)
   continue
  }
  const {arches,bays:n}=arcades.rhythm(L,arcadeStyle)
  const a=k*90,w=L/n,carved=arcadeStyle!=='plain'
  for(let f=floor;f<floor+count;f++){
   // The projecting ornaments reserve space, but the walkable slab
   // ends at the colonnade. Only the viaduct adds ground supports.
   const slab=half.slice()
   if(carved)slab[1-k]=2.24
   deck([x,y],slab,f)
   put(f,'Span@'+[type,L,floor,arcadeStyle],x,y,f*5,a,()=>K.run(type,L,floor*5,arcadeStyle))
   if(carved)for(let i=1;i<n;i++){
    const u=i*w-L/2,banner=recipe.palette!=='ashlar'&&(arches>1?i%(n/arches)===0:i%2===1)
    for(const e of [0,180])put(f,'Pier@'+[type,banner],x+u*(1-k),y+u*k,f*5,a+e,
     ()=>K.shape(g=>arcades.pier(g,K,banner,!!f)))
   }
   for(let i=0;i<n;i++){
    const u=(i+.5)*w-L/2,door=type==='wing'&&!f&&i===Math.floor(n/2)
    if(type!=='wall'){
     put(f,'Groin@'+[w,type==='wing',!i],x+u*(1-k),y+u*k,f*5,a,()=>K.shape(g=>vault(g,w,type==='wing',!i,K)))
     lamps.push([x+u*(1-k),y+u*k,f*5+3.282,'warm',24])
    }
    for(const e of type==='wall'?[0]:[0,180]){
     if(carved&&f)put(f,'Balustrade@'+w,x+u*(1-k),y+u*k,f*5,a+e,()=>K.shape(g=>arcades.balustrade(g,K,w)))
     put(f,'Gallery@'+[type,w,door,carved],x+u*(1-k),y+u*k,f*5,a+e,
      ()=>carved?K.shape(g=>arcades.gallery(g,K,w)):K.passage(type,w,door),e?-u:u)
    }
   }
  }
  if(type==='wall'&&L>=18&&recipe.fortified){
   const sign=k?Math.sign(x-center[0])||1:Math.sign(center[1]-y)||1
   put(0,'Watch',x+sign*k*4.015,y-sign*(1-k)*4.015,0,a+(sign<0?180:0),K.watch)
  }
  if(type!=='wall'){
   const name='Gable@'+[type,L],z=5*(floor+count)
   put('Roof',name,x,y,z,a,()=>K.runRoof(type,L))
   if(link.lantern&&link.lantern!=='classic'&&L>=10){
    // Place the pair over the piers flanking the central arch. Shorter
    // walks and clear spans receive a single light on the centreline.
    const stations=arches>1?[-L/(2*arches),L/(2*arches)]:[0]
    const r=type==='wing'?1.64:1.274
    const roof=lanterns.sampler(surfaces[name])
    for(const u of stations)put('Roof','BridgeLight@'+[type,link.lantern],x+u*(1-k),y+u*k,z,a,
     ()=>lanterns.lantern(K,roof,0,0,r,link.lantern,.39))
   }
  }
 }
 out.group('Garden')
 if(court)courtWork.build(court,out,recipe.courtStyle,recipe.gardens&&recipe.gardenStyle==='orchard')
 const hall=gate&&(!recipe.courtStyle||recipe.courtStyle==='classic')&&blocks.find(b=>['hall','keep'].includes(b.type)&&b.at[0]===gate.at[0])
 if(hall){
  const [x,y]=gate.at,start=y+gate.delta[1]+gate.extent[1],L=hall.at[1]-hall.half[1]-start
  const avenue={at:[x,start+L/2],half:[6,L/2]}
  if(L>10&&![...paths,...blocks].some(o=>o.type!=='bridge'&&overlaps(avenue,o))){
   put('Island','Processional',...avenue.at,0,0,()=>K.path(L))
   for(const s of [-1,1])for(let j=0;j<4;j++)put('Island','Beacon',x+s*5.36,start+(j+.5)*L/4,0,0,K.beacon)
  }
 }
 if(recipe.gardens){
  const walkways=[...blocks,...projections,...(court?.parts||[]),...paths.filter(p=>p.type!=='bridge'||p.arcadeStyle!=='plain')]
  // Keep the gatehouse, the inner court and the long front wall visible.
  // Reserve the central aisle between each keep and the southern wall.
  if(recipe.fortified&&gate)for(const b of blocks.filter(b=>b.type==='keep')){
   const depth=b.at[1]-gate.at[1]
   if(depth>0)walkways.push({at:[b.at[0],gate.at[1]+depth/2],half:[b.half[0]+4,depth/2]})
  }
  const vistas=[]
  // Keep the axis under the principal arches clear. Either side of it
  // switch to low beds so the high openings can be seen from the court.
  const viaducts=paths.filter(p=>p.arcadeStyle==='viaduct'&&p.L>=18)
  for(const {at,k,L} of viaducts)vistas.push((x,y)=>{
   const p=[x,y]
   return Math.abs(p[k]-at[k])<Math.max(5,L*.193)&&Math.abs(p[1-k]-at[1-k])<Math.max(24,L*1.4)
  })
  const viewY=lo[1]+approachView(recipe)
  // Keep a broad forecourt in front of ceremonial entrances.
  for(const b of blocks)if(b.design.portal==='carved'&&b.type==='hall'){
   const d=lo[1],len=b.at[1]-b.half[1]-d
   walkways.push({at:[b.at[0],d+len/2],half:[b.half[0]+1,len/2]})
   // Protect the sightline to the rose when approaching from an offset bridge.
   if(gate&&recipe.approachStyle==='processional'&&recipe.approach!==0)vistas.push((x,y)=>{
    const t=(y-viewY)/(d+len-viewY)
    return t<1&&Math.abs(x-gate.at[0]-(b.at[0]-gate.at[0])*t)<b.half[0]*t+3.6
   })
  }
  for(let x=lo[0]+5;x<hi[0]-3;x+=8)for(let y=lo[1]+5;y<hi[1]-3;y+=9){
   if(gate&&recipe.fortified&&y<gate.at[1]+10)continue
   if(gate&&Math.abs(x-gate.at[0])<9)continue
   if(vistas.some(inside=>inside(x,y)))continue
   if(gate&&y<gate.at[1]+13&&Math.abs(x-gate.at[0])<18)continue
   if(walkways.some(o=>overlaps(o,{at:[x,y],half:[3.6,3.6]})||
    (Math.abs(o.at[0]-x)<3.7&&Math.abs(o.at[1]-y)<o.half[1]+9)||
    (Math.abs(o.at[1]-y)<3.7&&Math.abs(o.at[0]-x)<o.half[0]+9)))continue
   const v=Math.abs(x*13+y*43+Math.round(y*.4))%3
   const low=viaducts.some(({at,k,L})=>Math.abs([x,y][k]-at[k])<=L*.52&&Math.abs([x,y][1-k]-at[1-k])<L*1.9)
   if(recipe.gardenStyle==='orchard')put('Garden','Orchard@'+[v,low],x,y,0,90*(v+1),
    ()=>K.shape(g=>require('./orchard.cjs').bed(g,K,v,low)))
   else put('Garden',(low?'Parterre@':'Fir@')+v,x,y,0,0,()=>K.garden(v,low))
  }
 }
 const triangles=plan.reduce((a,[,p])=>a+surfaces[p].faces.length,0)
 const heights=new Map()
 for(const [name,m] of Object.entries(surfaces))heights.set(name,m.verts.reduce((h,v)=>Math.max(h,v[2]),0))
 const peak=plan.reduce((h,[,name,,,z])=>Math.max(h,z+heights.get(name)),0)
 const stats={staircases:plots.reduce((v,{d})=>v+d.flights.length*d.last,0)+wells.reduce((v,n)=>v+n.levels-1,0),buildings:blocks.length,connections:paths.length,bridges:paths.filter(p=>p.type==='bridge').length,modules:Object.keys(surfaces).length,triangles,span,peak:+peak.toFixed(1)}
 const doc={recipe,plan,surfaces,components,decks,wells,rooms,lamps,stats,center,lo,hi,gate:gate?.at}
 Object.defineProperty(doc,'court',{value:court})
 Object.defineProperty(doc,'plots',{value:plots})
 Object.defineProperty(doc,'sites',{value:blocks.map(({id,half,extent,delta})=>({id,half,extent,delta}))})
 return doc
}
module.exports={compileCampus,layout,approachView,types,ways,size,replaceDesign,siteFromPlots,individualPlan}
