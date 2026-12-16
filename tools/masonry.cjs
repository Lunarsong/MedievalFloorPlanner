// Legacy compact recipes are seeds only. All geometry consumes solved grid
// edges, decks and roof regions from plan.cjs, in local metres.
const {uses,furnish,casework,endBays}=require('./campus-rooms.cjs')
const hallWork=require('./hall-work.cjs')
const wagon=require('./wagon-vault.cjs')
const castle=require('./castle-work.cjs')
const profile=require('./tower-profile.cjs')
const stonework=require('./tower-work.cjs')
const gothic=require('./gothic-work.cjs')
const {reveal,pointed}=require('./gothic.cjs')
const {vault,hallOrder}=require('./rib-vault.cjs')
const towerFit=require('./tower-fit.cjs')
const flight=require('./campus-stair.cjs')
const {palettes}=require('./college.cjs')
const {defaults,validate}=require('./components.cjs')
const {assembly}=require('./assembly.cjs')
const types=['spire','dome','orrery','crown','drum','keep','gate','hall']
const size=t=>t==='hall'?[12,16]:t==='orrery'?[9,9]:t==='keep'?[10,10]:[6,6]
const between=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
const compass=[[0,-1],[1,0],[0,1],[-1,0]]
const names={drum:'Round bastion',keep:'Square keep',spire:'Spire',orrery:'Observatory',crown:'Battlements',dome:'Copper dome',gate:'Gatehouse',hall:'Great hall'}
const fixed=type=>type==='hall'?1:type==='gate'?2:0
function resolve(input){
 const {type}=input
 check(types.includes(type),'Choose a masonry footprint.')
 const r={...profile.defaults,version:1,kind:'building',name:names[type],type,floors:fixed(type)||4,storeyHeight:type==='hall'?16.6:5,
  palette:'midnight',sweep:64,cover:'auto',trim:'auto',trimWidth:42,carving:'plain',shade:100,glazing:'auto',fortified:false,
  rooms:{},turretRooms:{},overrides:{},facing:[1,-1],phase:0,ports:[],abutments:[]}
 for(const field of ['hallUse','hallLight','ribFinish','hallGable','hallCrest','wingWindows','wingFit','hallFront','gateFront','gateCourt','crownStyle','keepRoof'])if(Object.hasOwn(input,field))r[field]=input[field]
 if(Object.hasOwn(input,"ridgeWidth"))r.ridgeWidth=input.ridgeWidth
 for(const k of Object.keys(input))check(Object.hasOwn(r,k),'Unknown building field '+k)
 Object.assign(r,input)
 validateFinishes(r)
 check(r.version===1&&r.kind==='building'&&typeof r.name==='string'&&r.name.trim()&&r.name.length<=56,'Choose a name up to 56 characters and version 1.')
 check(Object.hasOwn(palettes,r.palette)&&between(r.sweep,0,100)&&typeof r.fortified==='boolean','Choose a masonry palette and sweep.')
 check(fixed(type)?r.floors===fixed(type):between(r.floors,2,12),'Choose a valid storey count for '+r.name+'.')
 check(r.storeyHeight===(type==='hall'?16.6:5),'Masonry uses 5 m storeys or a single 16.6 m vaulted hall.')
 check(Array.isArray(r.facing)&&r.facing.length===2&&r.facing.every(v=>v===1||v===-1)&&between(r.phase,0,4),'Invalid entrance orientation.')
 for(const list of [r.ports,r.abutments])check(Array.isArray(list)&&list.every(v=>typeof v==='string'&&/^[0-3]-(used|[0-9]|1[0-2])$/.test(v)),'Invalid connection.')
 check(r.rooms&&typeof r.rooms==='object'&&!Array.isArray(r.rooms)&&Object.entries(r.rooms).every(([f,use])=>
  type!=='hall'&&String(+f)===f&&between(+f,0,r.floors-1)&&typeof use==='string'&&Object.hasOwn(uses,use)),'Choose a valid room and floor in '+r.name+'.')
 check(Number.isFinite(r.shade)&&r.shade>=40&&r.shade<=145,'Choose lightness between 40 and 145.')
 check(r.glazing==='auto'||Object.hasOwn(require('./components.cjs').choices.glazing,r.glazing),'Choose a glazing style.')
 validate({...defaults,...r,glazing:r.glazing==='auto'?'clear':r.glazing})
 return r
}

function toPlan(input){
 const m=resolve(input),{type,floors,storeyHeight,name,rooms,fortified,phase,facing,ports,abutments,cover,trim,trimWidth,carving,shade,overrides}=m
 const [w,d]=size(type),n=Math.max(10,w+4,d+4),x=(n-w)/2,y=(n-d)/2
 const rows=Array.from({length:n},(_,i)=>i<y||i>=y+d?'.'.repeat(n):'.'.repeat(x)+'#'.repeat(w)+'.'.repeat(x))
 const stone=m.palette,real=stone==='ashlar'
 return {version:1,name,rows,type,stone,floors,storeyHeight,rooms,turretRooms:m.turretRooms,fortified,phase,facing,ports,abutments,
  ...Object.fromEntries(Object.keys(profile.options).map(k=>[k,m[k]])),
  ...(Object.hasOwn(m,'gateCourt')?{gateCourt:m.gateCourt}:{}),
  ...(Object.hasOwn(m,'gateFront')?{gateFront:m.gateFront}:{}),
  ...(Object.hasOwn(m,'hallFront')?{hallFront:m.hallFront}:{}),
  ...Object.fromEntries(Object.keys(hallWork.finishes).filter(k=>Object.hasOwn(m,k)).map(k=>[k,m[k]])),
  ...(Object.hasOwn(m,'hallUse')?{hallUse:m.hallUse}:{}),
  ...(Object.hasOwn(m,'keepRoof')?{keepRoof:m.keepRoof}:{}),
  ...(Object.hasOwn(m,'crownStyle')?{crownStyle:m.crownStyle}:{}),
  ...(m.ridgeWidth!=null?{ridgeWidth:m.ridgeWidth}:{}),cover,trim,trimWidth,carving,shade,overrides,palette:palettes[stone].frame,
  glazing:m.glazing==='auto'?(real?'clear':'amber'):m.glazing,shutters:'none',windowShape:'lancet',masonry:'dressed',
  storybook:!real,relative:true,curve:m.sweep,pitch:47,bow:real?0:26,
  gables:type==='hall'?[[x+w/2,y+d-1,'S'],[x+w/2,y,'N']]:[]}
}
function validateFinishes(r){
 for(const [k,options] of Object.entries(hallWork.finishes))if(Object.hasOwn(r,k))
  check(typeof r[k]==='string'&&Object.hasOwn(options,r[k]),'Invalid hall finish '+k)
 if(Object.hasOwn(r,'keepRoof'))check(typeof r.keepRoof==='string'&&Object.hasOwn(require('./keep-roof.cjs').styles,r.keepRoof),'Choose a keep roof.')
 if(Object.hasOwn(r,'gateCourt'))check(typeof r.gateCourt==='string'&&Object.hasOwn(require('./gate-court.cjs').styles,r.gateCourt),'Choose a gate forecourt.')
 if(Object.hasOwn(r,'gateFront'))check(typeof r.gateFront==='string'&&Object.hasOwn(require('./gate-front.cjs').styles,r.gateFront),'Choose a gate front.')
 if(Object.hasOwn(r,'hallFront'))check(typeof r.hallFront==='string'&&Object.hasOwn(require('./hall-front.cjs').styles,r.hallFront),'Choose a hall front.')
 if(Object.hasOwn(r,'crownStyle'))check(typeof r.crownStyle==='string'&&Object.hasOwn(require('./clock-tower.cjs').styles,r.crownStyle),'Choose a crown finish.')
}
function validatePlan(r){
 validateFinishes(r)
 if(Object.hasOwn(r,'hallUse'))check(typeof r.hallUse==='string'&&Object.hasOwn(hallWork.uses,r.hallUse),'Choose a hall arrangement.')
 for(const [key,choices] of Object.entries(profile.options))
  check(Object.hasOwn(choices,r[key])||key==='vault'&&r.type==='hall'&&Object.hasOwn(wagon.styles,r[key]),'Invalid tower setting '+key)
 check(Object.hasOwn(palettes,r.stone)&&[...types,'plain'].includes(r.type),'Choose a stone finish and architectural detail.')
 check(typeof r.fortified==='boolean'&&between(r.phase,0,4)&&Array.isArray(r.facing)&&r.facing.length===2&&r.facing.every(x=>x===1||x===-1),'Invalid masonry details.')
 check(r.rooms&&typeof r.rooms==='object'&&!Array.isArray(r.rooms)&&Object.entries(r.rooms).every(([f,use])=>
  String(+f)===f&&between(+f,0,r.floors-1)&&Object.hasOwn(uses,use)),'Choose a valid room and floor.')
 check(r.turretRooms&&typeof r.turretRooms==='object'&&!Array.isArray(r.turretRooms)&&
  Object.entries(r.turretRooms).every(([key,use])=>/^[012]:([0-9]|1[01])$/.test(key)&&
   Number(key.split(':')[1])<r.floors&&typeof use==='string'&&Object.hasOwn(profile.turretUses,use)),
  'Choose a valid turret, floor and furnishing.')
 check(r.storeyHeight<=6||r.floors===1&&!r.loft,'Use a single storey without a loft for halls over 6 m.')
}
function bounds(cells){
 const a=cells.map(p=>p[0]),b=cells.map(p=>p[1])
 const x0=Math.min(...a),x1=Math.max(...a)+1,y0=Math.min(...b),y1=Math.max(...b)+1
 return {at:[x0+x1,-y0-y1],half:[x1-x0,y1-y0],full:cells.length===(x1-x0)*(y1-y0)}
}
// A centre line on a joint consumes both half-openings. Reserve the actual
// bays before choosing a stair or automatic entrance, never cut a portal
// behind a painted window, inside a setback, or through a flue.
function contact(levels,s,f){
 const {at,half}=levels[0].core||bounds(levels[0].cells),k=s%2,j=1-k,sign=compass[s][j]
 const face=levels[f]?.edges.filter(e=>e.rot===90*s&&Math.abs(e.a[k]+e.b[k]-2*at[k])<=2)||[]
 // Follow the centre line until it actually meets the building. A wing
 // projecting elsewhere on the same side must not shorten this crossing.
 const distance=Math.max(...face.map(e=>sign*(e.a[j]-at[j])))
 const matches=face.filter(e=>sign*(e.a[j]-at[j])===distance)
 const mid=at.slice();mid[j]+=sign*distance
 const fits=matches.length===(half[k]%2?1:2)&&matches.every(e=>!e.offset)
 return {mid,matches,distance,fits}
}
function connections(r,levels){
 for(const list of [r.ports,r.abutments])check(Array.isArray(list)&&list.every(v=>typeof v==='string'&&/^[0-3]-(used|[0-9]|1[0-2])$/.test(v)),'Invalid connection.')
 for(const mark of [...r.ports,...r.abutments]){
  const [side,f]=mark.split('-'),s=+side
  if(f==='used'||+f>=r.floors&&r.abutments.includes(mark))continue
  const {mid,matches,fits}=contact(levels,s,f)
  const blocked=r.abutments.includes(mark)
  if(blocked&&!matches.length)continue
  check(fits,r.name+' needs a straight centred wall facing the link on floor '+f+'.')
  for(const e of matches){
   if(blocked)e.abut=true
   else e.portal=mid
  }
 }
}

// A roof ornament, wall treatment and circulation core fit independently.
// No dimensions here select a building. Only the legacy seed has a size.
function fit(spec,pool,output,emit){
 const {recipe:r,wall,roofs,levels}=spec
 const {type,storeyHeight:H,floors}=r
 const core=levels[0].core
 const {at,half}=core||bounds(spec.cells),[R]=half
 const out=assembly({...r,palette:r.stone,sweep:r.curve},pool)
 const {K,put,deck,rooms,wells,lamps,plan,surfaces}=out
 const n={id:r.name,at:[0,0],type,levels:floors,ports:new Set(r.ports),half,rooms:r.rooms,lookouts:core?.lookouts}
 const grouped=new Set()
 const tower=!['plain','hall'].includes(type)
 const landing=!!core,facets=core?.N||0
 const inside=(x,y)=>landing&&x>=core.i&&x<core.i+R&&y>=core.j&&y<core.j+R
 if(landing){
  const s=flight.well(n,r.facing),angle=core.turret?.roll??(s.sign<0?180:0)
  if(core.turret){
   Object.assign(s,{turret:core.turret,x0:-s.w,x1:0,x2:s.w,y0:R+1.64,y1:R+5.84,y2:R+5.93+s.w})
   for(let f=0;f<floors;f++)n.ports.add(core.turret.face*4/core.N+'-'+f)
  }
  wells.push(s)
  for(const [f,level] of levels.entries()){
   const place=(key,fn)=>put(f,key,0,0,f*H,angle,()=>K.shape(g=>fn(g,s,K.C,K.trim,K.gold)))
   deck(n.at,half,f,!!facets,core.polygon)
   for(const [x,y] of level.cells)if(!inside(x,y)){
    const p=[x*2+1-at[0],-y*2-1-at[1]]
    deck(p,[1,1],f)
    put(f,'WingFlags',...p,f*H,0,()=>K.slab(2,2))
   }
   place('Landing@'+[type,R,core.shape,!!s.turret,f?f===floors-1?'top':'mid':'base'],(g,s,C,t,c)=>flight.slab(g,s,type,R,f,C,t,c,core.polygon))
   if(f<floors-1)place('Stair@'+[s.w,s.x0,s.y0,f===0],(g,s,C,t,c)=>flight.stair(g,s,C,t,c,!f))
  }
  if(s.turret)require('./stair-turret.cjs').build(out,s,r,core)
  spec.flights=[];spec.stairs=null
 }
 if(facets){
  fitFacets(spec,out,core,inside,grouped)
  if(r.vault!=='none'&&profile.supports(type))
   put('Roof','Vault@'+[core.shape,R,r.vault],0,0,(floors-1)*H,0,()=>K.shape(g=>vault(g,K,core.polygon,H,r.vault)))
 }
 fitRuns(spec,out,at,grouped)
 if(landing){
  const fitCase=casework(core,out),ends=endBays(spec,core)
  for(let f=0;f<floors;f++)rooms.push(furnish(n,wells[0],f,put,K,lamps,fitCase,ends.get(f)))
 }
 if(tower&&!r.loft&&!r.jetty&&!r.jetties.length&&!r.hearths.length&&!r.turrets.length){
  for(const roof of roofs)if(roof.level===floors&&!roof.lights.length&&!roof.edges.some(e=>e.gable)){
   if(facets){
    const wings=roof.cells.filter(p=>!inside(...p))
    fitCrown(spec,roof,out,at,facets,core)
    if(wings.length)terrace(roof,inside,at,put,K,H*floors)
   }else fitCrown(spec,roof,out,at,0)
  }
 }
 for(const [i,[layer,key,x,y,z,a]] of plan.entries()){
  output[key]=surfaces[key]
  emit(layer,key,x+at[0],y+at[1],z,a,out.components[i].id)
 }
 const shift=([x,y,...q])=>[x+at[0],y+at[1],...q]
 for(const item of [...out.decks,...rooms,...wells])item.at=shift(item.at)
 Object.assign(spec,{decks:out.decks,rooms,wells,lamps:lamps.map(shift),
  outline:core?.shape==='round'?'drum':core?.shape||(landing?'square':'grid'),origin:at})
 return {grouped,landing}
}

function fitFacets({recipe:r,wall,levels,roofs},out,core,inside,grouped){
 const {N,R}=core
 const {put,K}=out,{type,floors,storeyHeight:H,fortified,facing:[east,north]}=r
 const custom=profile.supports(type)&&(core.turret||r.towerShape!=='auto'||r.towerWindows!=='auto'||r.buttresses!=='auto'||r.gallery!=='none'||r.portal==='carved'||r.cluster!=='none')
 const piers=new Set(),lights=Array.from({length:N},()=>[])
 const lookouts=core.lookouts||[]
 if(lookouts.length){
  const pitch=roofs.find(roof=>roof.level===floors)?.style.pitch||r.pitch
  for(const q of lookouts){
   require('./lookout.cjs').build(out,r,q,pitch)
   piers.add(q.face);piers.add((q.face+N-1)%N)
  }
 }
 const drum=N===12,opening=N===4?(north>0?2:0):drum?(east>0?(north>0?4:2):(north>0?8:10)):(east>0?(north>0?3:1):(north>0?5:7))
 for(const [f] of levels.entries()){
  const faces=towerFit.facets(core)
  towerFit.shoulder(out,core,levels[f],f,faces,levels[f+1])
  towerFit.mapBays(core,wall.filter(e=>e.f===f&&e.outer&&inside(e.x,e.y)),faces,grouped)
  // A pier needs support down to its foot. Stop the stack if a wing
  // turns the corner. Keep the mouths of links clear on every floor.
  for(const b of faces)if(b.open.length||b.paint.length||b.h<2.74&&(
   b.portal||b.blocked||core.turret?.face===b.i||r.ports.includes(b.i*4/N+'-used'))){
   piers.add(b.i);piers.add((b.i-1+N)%N)
  }
  // A painted window or wing can occupy the diagonal entrance. Keep
  // one way in from outside even when the preferred face is spoken for.
  let entrance=-1
  if(!f&&!wall.some(e=>e.authored&&e.outer&&e.kind==='door')){
   const free=i=>!lookouts.some(q=>q.face===i&&q.start<=1)&&i!==core.turret?.face&&!faces[i].paint.length&&!faces[i].open.length&&!faces[i].blocked
   const broad=r.portal==='carved'?[opening,(opening-1+N)%N,(opening+1)%N].find(i=>
    free(i)&&faces[i].h>2.68&&!faces[i].portal&&!r.ports.includes(i*4/N+'-used')):undefined
   if(broad!==undefined)entrance=broad
   else if(free(opening))entrance=opening
   else if(!wall.some(e=>!e.f&&e.outer&&e.kind==='door'&&(e.portal||!inside(e.x,e.y)))){
    for(let d=1;d<=N/2&&entrance===-1;d++)
     entrance=[(opening+d)%N,(opening-d+N)%N].find(free)??-1
    check(entrance!==-1,'Add a ground-floor door or leave a tower face clear for the entrance.')
   }
  }
  for(let i=0;i<N;i++){
   const {h,d}=faces[i],deg=i*360/N,a=deg*Math.PI/180,x=Math.sin(a)*d,y=-Math.cos(a)*d
   const stair=core.turret?.face===i
   if(stair)check(!faces[i].open.length&&!faces[i].paint.length&&!faces[i].portal&&!faces[i].blocked,'Leave the stair turret face clear or choose another side.')
   const balcony=f===floors-1&&core.gallery?.face===i
   if(balcony){
    check(!faces[i].open.length&&!faces[i].paint.length&&!faces[i].portal&&!faces[i].blocked,'Leave the gallery opening clear or choose another side.')
    const {half,depth,polygon}=core.gallery
    out.deck([0,0],[R+depth,R+depth],f,false,polygon)
    out.decks.at(-1).gallery=true
    put(f,'Loggia@'+[half,depth],x,y,f*H,deg,()=>K.shape(g=>gothic.gallery(g,K,2*half,depth)))
   }
   if(towerFit.customFace(out,core,faces[i],f,grouped,r))continue
   const {portal,blocked}=faces[i]
   const room=lookouts.find(q=>q.face===i)
   const occupied=!!room&&f>=room.start-1
   const lookout=occupied&&f>=room.start
   const door=!!portal||i===entrance||stair||balcony||lookout
   if(i===entrance)core.entry=i
   const station=2*faces.slice(0,i).reduce((t,b)=>t+b.h,0)+h-faces[0].h
   if(custom){
    const mode=r.towerWindows==='auto'?(type==='drum'?'slit':'lancet'):r.towerWindows==='stacked'?'great':r.towerWindows
    const warm=(i*3+f*7+r.phase)%5<2
    const kind=stair?'Transept':type==='drum'?'Mural':'Bay'
    const banner=type==='drum'&&fortified&&i===(north>0?0:N/2)&&!r.ports.includes((north>0?0:2)+'-used')&&!door
    const blind=occupied&&!lookout||!!blocked||banner&&f>=floors-2
    if(banner&&f===floors-1)put(f,'Swallow',x,y,H*floors-.62,deg,K.swallow)
    const key=[R,door,'light',h.toFixed(5),mode,blind,warm,N,balcony,!!lookout]
    if(r.towerWindows==='stacked'&&!door&&!blind&&h>=1.79){
     lights[i].push({f,x,y,deg,warm,h,kind,station})
    }else put(f,kind+'@'+key,x,y,f*H,deg,()=>K.shape(g=>stonework.wall(g,K,2*h,mode,door,blind,N,warm,balcony,lookout)),station,h)
    if(r.portal==='carved'&&i===entrance&&!portal){
     const radius=stonework.doorway(2*h,mode)
     put(0,'Archivolt@'+[radius,h],x,y,0,deg,()=>K.shape(g=>gothic.portal(g,K,radius,4.42,1.34,h-radius)))
    }
    if(['stepped','pinnacle'].includes(r.buttresses)&&!piers.has(i))put(f,'Buttress@'+[f,floors,r.buttresses],...core.polygon[i],f*H,deg+180/N,
      ()=>K.shape(g=>stonework.pier(g,K,r,f,r.buttresses==='pinnacle')))
   }else if(drum){
    const blind=blocked||i%3!==0||fortified&&i===(north>0?0:6)&&f===floors-1
    const tier=Math.min(2,f)
    put(f,'Mural@'+[R,door,tier,blind],x,y,f*H,deg,()=>K.drumBay(R,door,tier,blind),station)
   }else{
    const standard=i%2===1&&floors>=3&&f>=floors-2&&(type==='orrery'||i===(east>0?1:7)||i===(east>0?5:3))
    if(standard&&f===floors-1)put(f,'Standard@'+R,x,y,f*H,deg,()=>K.shape(g=>g.banner(0,-.51,4.258,R*.45,8.41)))
    const light=standard?'standard':blocked?'blocked':(i*3+f*7+r.phase)%5<2?'warm':'cool'
    put(f,'Bay@'+[R,door,!!f,door?'entry':light],x,y,f*H,deg,()=>K.towerWall(R,door,f,light),station)
   }
  }
 }
 for(const column of lights)stonework.stack(out,column,N)
 if(drum&&!custom&&fortified&&!r.ports.includes((north>0?0:2)+'-used'))
  put(floors-1,'Swallow',0,north>0?-R:R,H*floors-1.16,north>0?0:180,K.swallow)
}

// Largest inscribed square in a roof region. Ties favour the centre, so a
// single added bay does not send an observatory to the edge of its terrace.
function seat(cells){
 const {at}=bounds(cells),rows=new Map()
 const count=(x,y)=>rows.get(x+','+y)||0
 let best={radius:0}
 for(const [x,y] of cells.slice().sort((a,b)=>a[1]-b[1]||a[0]-b[0])){
  const n=1+Math.min(count(x-1,y),count(x,y-1),count(x-1,y-1))
  rows.set(x+','+y,n)
  const u=2*(x+1)-n,v=n-2*(y+1),cost=Math.hypot(u-at[0],v-at[1])
  if(n>best.radius||n===best.radius&&cost<best.cost)best={radius:n,x:u,y:v,cost}
 }
 return best
}
function terrace(roof,inside,at,put,K,z){
 for(const [u,v] of roof.cells)if(!inside(u,v))
  put('Roof','Terrace',u*2+1-at[0],-v*2-1-at[1],z+.05,0,()=>K.slab(2,2))
 for(const e of roof.edges)if(!inside(e.x,e.y)){
  const [x,y]=e.a.map((v,i)=>(v+e.b[i])/2-at[i])
  put('Roof','Corbel',x,y,z,e.rot,()=>K.shape(g=>{
   g.box(0,.06,-.26,2,.65,.71,K.trim)
   g.box(0,.06,.41,2,.79,.17,'eedcbb')
  }))
 }
}
// Reserve these projections in Layout using the same seats as the mesh.
// An authored opening or a link on the outer face takes precedence.
function lanternGate(spec){
 const {recipe:r,levels,wall,roofs}=spec
 if(r.type!=='gate'||r.gateFront!=='lantern'||r.portal!=='carved'||r.fortified||r.floors!==2||
  r.storeyHeight<4.5||r.storeyHeight>6||r.jetty||r.jetties.length||r.loft||r.hearths.length||
  r.turrets.length||r.ports.some(p=>p.startsWith('0-'))||wall.some(e=>e.side==='S'&&(e.authored||e.abut||e.portal)))return null
 const roof=roofs.find(o=>o.level===2)
 if(!roof||roof.lights.length||roof.edges.some(e=>e.gable)||levels.some(l=>l.cells.length!==roof.cells.length))return null
 const {half:[a,b],full}=bounds(roof.cells)
 if(!full||a<6||a>12||b<6||b>12)return null
 return require('./gate-front.cjs').seat(a,b)
}
function gateDrums(spec){
 const {recipe:r,levels,wall,roofs}=spec
 if(r.type!=='gate'||!r.fortified||r.floors!==2||r.storeyHeight!==5||r.ports.includes('0-used')||
  r.loft||r.jetty||r.jetties.length||r.hearths.length||r.turrets.length||wall.some(e=>e.side==='S'&&e.authored))return []
 const roof=roofs.find(o=>o.level===2)
 if(!roof||roof.lights.length||roof.edges.some(e=>e.gable)||levels.some(l=>l.cells.length!==roof.cells.length))return []
 const {at,half:[a,b],full}=bounds(roof.cells)
 const origin=levels[0].core?.at||bounds(spec.cells).at
 if(!full||a<6||a>12||b<6||b>12||at.some((v,i)=>v!==origin[i]))return []
 const seat=castle.twinSeat(a)
 return [-1,1].map(s=>({x:s*seat.x,y:-b+seat.y,r:seat.r}))
}
function fitCrown(spec,roof,{K,put},at,facets,core){
 const {recipe:r}=spec
 const {type,floors,storeyHeight:H}=r,z=floors*H
 const {half,full}=bounds(roof.cells),q=core?{radius:core.R,x:at[0],y:at[1]}:seat(roof.cells),x=q.x-at[0],y=q.y-at[1],R=q.radius
 const square=full&&half[0]===half[1]
 // Project a bartizan only from an outside turn with four uninterrupted
 // bays in each direction. Short returns and re-entrant courts stay clear.
 if(type==='keep'&&z>=8){
  const starts=new Map(roof.edges.map(e=>[e.a.join(),e]))
  const ends=new Map(roof.edges.map(e=>[e.b.join(),e]))
  const reaches=(e,map,key)=>{
   for(let j=1,p=e;j<4;j++){
    p=map.get(p[key].join())
    if(p?.rot!==e.rot)return false
   }
   return true
  }
  const corners=[]
  for(const e of roof.edges){
   const a=e.a,prev=ends.get(a.join())
   if(!prev||(prev.rot+90)%360!==e.rot||!reaches(e,starts,'b')||!reaches(prev,ends,'a'))continue
   if(corners.some(b=>Math.hypot(a[0]-b[0],a[1]-b[1])<6))continue
   corners.push(a)
   const flag=prev.side==='S'||e.side==='S'
   const scale=(a[0]<at[0])?(flag?1.37:.89):(flag?.92:1.15)
   const x=a[0]-at[0],y=a[1]-at[1]
   // Only carry corner shafts down over a continuous pair of exterior
   // walls. Recesses or explicit openings retain their own trim.
   const fullHeight=r.fortified&&H>=3.6&&spec.levels.every((_,f)=>
    [e,prev].every(side=>spec.wall.some(b=>b.f===f&&b.outer&&b.side===side.side&&b.a.join()===side.a.join()&&!b.authored&&!b.portal)))
   if(r.fortified&&!fullHeight)continue
   if(fullHeight)for(let f=0;f<floors;f++)
    put(f,'CornerPier@'+[H,!f],x,y,f*H,prev.rot,()=>K.shape(g=>castle.pier(g,K,H,!f)))
   const offset=fullHeight?1.335:0
   const [dx,dy]=compass[prev.rot/90],[u,v]=compass[e.rot/90]
   const lift=scale*(fullHeight?.783:1)
   put('Roof','Bartizan@'+[flag,r.pitch,lift],x+offset*(dx+u),y+offset*(dy+v),z,0,()=>K.bartizan(flag,lift))
  }
 }
 if(type==='gate'&&full&&half.every(d=>d>=6&&d<=12)){
  const [a,b]=half
  const mid=bounds(roof.cells).at.map((v,i)=>v-at[i])
  const drums=gateDrums(spec)
  const flanked=!!roof.flanked||drums.length>0
  const lantern=!!(roof.flanked&&lanternGate(spec))
  put('Roof','Barbican@'+[a,b,z,r.pitch,flanked,r.fortified]+(lantern?',lantern':''),...mid,z,0,()=>K.gateTop(a,b,flanked,lantern))
  for(const {x,y,r} of drums)put(0,'GateDrum@'+r,x,y,0,0,()=>K.gateDrum(r))
 }else if(type==='keep'&&full&&half.every(t=>t>=9)&&z>=8&&r.keepRoof&&r.keepRoof!=='classic'){
  // The cap follows the entire painted wall, even when the stair core
  // has stayed put after an extension of just one side of the keep.
  const mid=bounds(roof.cells).at.map((v,i)=>v-at[i])
  require('./keep-roof.cjs').build({K,put},r,mid,half,z,roof.style.pitch)
 }else if(type==='keep'&&square&&R>=9&&z>=8){
  put('Roof','Citadel@'+[R,r.fortified],x,y,z,0,()=>K.keepCap(R))
  if(z>=20)put('Roof','Belfry@deck,'+r.pitch,x+R*.48,y+R*.32,z+1.22,0,()=>K.lanternTower(false))
 }else if(facets&&type==='orrery'&&R>=8){
  require('./clock-tower.cjs').build({K,put},r,core,R,x,y,z,roof.style.pitch)
 }else if(facets&&(type==='dome'||type==='orrery'&&R<8)){
  require('./cupola.cjs').build({K,put},r,core,R,0,0,z,roof.style.pitch)
 }else if(facets&&profile.supports(type)&&(r.towerShape!=='auto'||r.apex!=='centre'||r.cluster!=='none')){
  put('Roof','Cap@'+[type,core.shape,R,floors,roof.style.pitch,r.curve,r.apex],0,0,z,0,
   ()=>K.shape(g=>stonework.roof(g,K,r,core,roof.style.pitch)))
 }else if(facets===12){
  put('Roof','Parapet@'+R,x,y,z,0,()=>K.drumCap(R))
 }else{
  const pinnacle=['spire','dome','orrery'].includes(type)
  if(pinnacle&&R<4)return
  if(!facets){
   // Tile only occupied cells. Leave courts open. Parapets follow real
   // exposed edges rather than the bounding rectangle of the upper floor.
   for(const [u,v] of roof.cells)put('Roof','Terrace',u*2+1-at[0],-v*2-1-at[1],z+.05,0,()=>K.slab(2,2))
   for(const e of roof.edges){
    const [u,v]=e.a.map((a,i)=>(a+e.b[i])/2-at[i])
    put('Roof','Coping@'+pinnacle,u,v,z,e.rot,()=>K.shape(g=>{
     g.box(0,.02,-.39,2,.83,.52,K.trim)
     g.box(0,-.33,-.27,2,.24,.089,K.gold,'Metal')
     if(!pinnacle){
      g.box(0,0,.115,2,.54,.55,K.trim)
      g.box(0,0,.66,1.12,.54,.78,K.C.stone,K.C.rock)
      g.box(0,0,1.395,1.26,.678,.145,'eedcbb')
     }
    }))
   }
  }
  const lift=facets?0:.44
  if(type==='orrery'&&R>=8){
   require('./clock-tower.cjs').build({K,put},r,null,R,x,y,z+lift,roof.style.pitch)
  }else if(type==='dome'||type==='orrery'){
   require('./cupola.cjs').build({K,put},r,null,R,x,y,z+lift,roof.style.pitch)
  }else if(pinnacle||facets){
   const cap=type,h=(1.34*R+floors*2.09)*roof.style.pitch/47
   const flag=floors>=5||type==='crown'
   const bell=cap==='spire'&&facets&&floors>=7?(r.facing[0]===1?3:1):-1
   if(bell>=0){
    const a=bell*Math.PI/2+Math.PI/8,d=R/Math.cos(Math.PI/8)+.87
    put('Roof','Belfry@'+r.pitch,x+Math.cos(a)*d,y+Math.sin(a)*d,z,0,K.lanternTower)
   }
   put('Roof','Cap@'+[cap,R,h,flag,bell],x,y,z+lift,0,()=>K.crown(cap,R,h,flag,bell))
  }
 }
 roof.crowned=true
}

// Collect maximal straight runs, split at every explicit bay. A painted
// opening always outranks an automatic ornament on the same wall.
function fitRuns(spec,out,at,grouped){
 const {recipe:r,wall,roofs}=spec,{K,put,lamps}=out
 const {storeyHeight:H,type}=r
 const approach=lanternGate(spec)
 const hall=type==='hall',grand=hall&&H>=11.5
 let crowned=false
 const order=grand&&r.portal==='carved'&&r.hallFront!=='classic'?r.hallFront:null
 const room=hall&&H>=10&&r.floors===1?banquetRoom(spec):null
 const limits=room&&bounds(spec.cells)
 const full=room&&r.vault!=='none'&&limits.full&&room.D===limits.half[1]&&room.R===limits.half[0]
 const barrel=full&&Object.hasOwn(wagon.styles,r.vault)?wagon.order(room,H,r.vault):null
 const vaulted=barrel||(full?hallOrder(room,H):null)
 const byStart=new Map(),remaining=new Set()
 const previous=new Map(wall.filter(e=>e.outer).map(e=>[[e.f,...e.b].join(),e]))
 const next=new Map(wall.filter(e=>e.outer).map(e=>[[e.f,...e.a].join(),e]))
 function returns(run){
  const a=run[0],b=run.at(-1),q=[]
  if(previous.get([a.f,...a.a].join())?.rot===(a.rot+270)%360)q.push(-run.length)
  if(next.get([b.f,...b.b].join())?.rot===(b.rot+90)%360)q.push(run.length)
  return q
 }
 for(const e of wall){
  if(e.style==='college'){
   check(!grouped.has(e),'Move the college entrance clear of the tower.')
   grouped.add(e)
   const course=e.center[e.rot%180===0?0:1]*(e.rot>=180?-1:1)
   require('./college-entry.cjs').entry(out,e.center.map((v,i)=>v-at[i]),e.rot,H,course)
   continue
  }
  if(grouped.has(e)||e.projected||!e.outer||e.offset||e.style==='round'||e.style==='square'&&!e.portal||e.kind==='turret'||e.authored&&
   (['hatch','oriel','brace'].includes(e.kind)||e.kind==='door'&&!e.portal||e.kind==='window'&&r.windowShape!=='lancet'))continue
  if(e.kind==='door')e.archway=true
  byStart.set([e.f,e.rot,...e.a].join(),e);remaining.add(e)
 }
 const locate=(e,t=1)=>e.a.map((a,i)=>a+(e.b[i]-a)*t/2-at[i])
 const anchor=e=>e.rot%180===0?0:1
 const follow=(e,p)=>byStart.get([e.f,e.rot,...p].join())
 function decorate(run){
  const e=run[0],f=e.f,z=H*f,w=2*run.length,p=locate(e,w/2),rot=e.rot
  const port=run.find(b=>b.portal),gate=run.some(b=>b.kind==='door')
  const seated=!port||port.portal.every((v,i)=>v===p[i]+at[i])
  const intact=seated&&run.every(b=>!b.authored)
  const blind=run.some(b=>b.abut)
  const course=mid=>(mid[anchor(e)]+at[anchor(e)])*(rot>=180?-1:1)
  const place=(key,fn)=>put(f,key,...p,z,rot,fn,course(p))
  const gable=roofs.find(t=>t.level===f+1&&t.edges.some(b=>b.gable&&b.side===e.side&&b.x===e.x&&b.y===e.y))
  // Fit a symmetric entrance around the actual door. Let the outer
  // lancets yield to hand-painted bays without dropping the whole rose.
  const opening=(center,radius)=>{
   for(const b of run){
    const dx=Math.abs((b.a[anchor(e)]+b.b[anchor(e)])/2-center[anchor(e)])
    if(dx>=radius+1)continue
    Object.assign(b,{archway:true,joint:center,clearRadius:radius})
    if(!f&&b.kind==='door'){
     const d=spec.doors.find(v=>v.side===b.side&&v.x===b.x&&v.y===b.y)
     if(d)d.center=center
     b.center=center
    }
   }
  }
  if(grand&&gable&&w>=12&&gate){
   const bay=run.findIndex(b=>b.kind==='door')
   const index=anchor(e),axis=(e.b[index]-e.a[index])/2
   const offset=x=>(x[index]-e.a[index])*axis/2
   const clear=v=>v&&!v.authored&&!v.abut
   let start=bay,end=bay+1
   while(clear(run[start-1]))start--
   while(clear(run[end]))end++
   // Include the painted edges when locating the centre of the gable.
   const edge=gable.edges
   const all=new Map(edge.filter(b=>b.side===e.side&&b.gable).map(b=>[b.a.join(),b]))
   let first=e,last=e
   const prev=b=>all.get(b.a.map((v,i)=>2*v-b.b[i]).join())
   while(prev(first))first=prev(first)
   while(all.has(last.b.join()))last=all.get(last.b.join())
   const middle=(offset(first.a)+offset(last.b))/2
   const center=port?offset(port.portal):Math.max(bay,Math.min(middle,bay+1))
   const half=Math.min(14-(center%1),center-start,end-center)
   if(half>=3&&clear(run[bay])){
    const l=center-half,u=center+half,size=4*half,atDoor=locate(e,center*2)
    if(l)decorate(run.slice(0,l))
    opening(atDoor.map((v,i)=>v+at[i]),2.34)
    const carved=r.portal==='carved'&&size>=16
    // The crossing supplies its own roof and paving at a linked door.
    const front=order&&size>=18?order:null
    const corners=front?returns(run.slice(l,u)):[]
    const ends=vaulted&&(front||barrel)?require('./hall-front.cjs').shoulders(size,H,atDoor,rot,vaulted):null
    const key='Rose@'+[size,H,carved]+(front?','+[front,...corners,...(ends||[])]+(port?',linked':''):ends?'@limits'+ends:'')
    put(f,key,...atDoor,z,rot,()=>K.facade(size,H,carved,front,!!port,corners,ends),course(atDoor))
    if(front&&room){
     // The outside porch and linked passage both face away from
     // the nave. Seat the inner order against the back of the reveal.
     const inward=atDoor.map((v,k)=>v-.746*compass[rot/90][k])
     put(f,'InnerPortal',...inward,z,(rot+180)%360,()=>K.shape(g=>gothic.portal(g,K,2.34,5.42,2.41,1)))
    }
    // Paved links leave room for a shallow portal. A roofed link
    // needs the full width for the arcade meeting the entrance.
    if(front==='sunburst'){
     crowned=true
     if(port&&!r.abutments.includes(rot/90+'-'+(f+1)))
      put(f,'Archivolt@sunburst',...atDoor,z,rot,()=>K.shape(g=>gothic.portal(g,K,2.34,5.42,2.41,1)))
    }
    if(front&&center===middle)all.get(e.a.join()).hallFront=front
    all.get(e.a.join()).rose=true
    if(u<run.length)decorate(run.slice(u))
    return
   }
  }
  if(intact&&type==='gate'&&w>=12&&w<=24&&H>=4&&H<=6){
   const end=rot%180===0&&!blind&&w===2*bounds(spec.levels[f].cells).half[0]
   if(gate||end&&!f)opening(p.map((v,i)=>v+at[i]),end&&!f?2.52:1.56)
   const ornate=r.portal==='carved'&&end&&!f&&rot===0&&!port
   const corners=returns(run)
   const lantern=rot===0&&end&&approach
   const blindHead=lantern&&f===1
   place('Gate@'+[end,f,gate,w,H,ornate,r.fortified,r.towerWindows,...corners]+(blindHead?',lantern':'')+(blind?',abut':''),()=>K.gateWall(end,f,gate,w,H,ornate,corners,blindHead,blind))
   if(ornate&&!r.fortified&&r.floors===2&&H>=4.5){
    if(lantern){
     const court=require('./gate-court.cjs'),fit=court.order(approach,r.gateCourt)
     spec.gateApron={at:[at[0]+p[0],at[1]+p[1]-8],half:[fit?fit.x+2.26:4,8]}
     if(fit){
      spec.gateApron.beacon=fit.x
      court.build(out,p,fit)
     }
     place('Gatefront@'+[w,H,'lantern'],()=>K.shape(g=>require('./gate-front.cjs').build(g,K,approach,H,r.curve)))
    }else if(r.gateFront!=='lantern'){
     place('Gatefront@'+[w,H],()=>K.shape(g=>require('./fronts.cjs').gatefront(g,K,w,H)))
     put(f,'Archivolt@procession'+H,p[0],p[1]-2.14,z,rot,()=>K.shape(g=>gothic.portal(g,K,2.59,H-.72,1.92,1)))
    }else{
     place('Archivolt@gate'+H,()=>K.shape(g=>gothic.portal(g,K,2.52,H-.88,Math.min(1.92,H*.388),1)))
     return
    }
    for(const roof of spec.roofs)if(roof.level===2&&roof.cells.some(([x,y])=>x===e.x&&y===e.y))roof.flanked=true
   }else if(ornate&&r.fortified&&r.floors===2&&H===5&&!wall.some(b=>b.side==='S'&&b.authored)){
    place('Foregate@'+H,()=>K.shape(g=>castle.foregate(g,K,H)))
    put(f,'Archivolt@fort'+H,p[0],p[1]-1.73,z,rot,()=>K.shape(g=>gothic.portal(g,K,2.895,H-.305,2.19,1)))
   }else if(ornate)place('Archivolt@gate'+H,()=>K.shape(g=>gothic.portal(g,K,2.52,H-.88,Math.min(1.92,H*.388),1)))
   return
  }
  if(intact&&type==='keep'&&w>=18&&H>=3.6&&H<=6){
   const front=rot===0&&!f&&!blind&&w===2*bounds(spec.cells).half[0]
   const entry=front&&!port
   if((gate||front)&&!blind)opening(p.map((v,i)=>v+at[i]),1.56)
   const ornate=entry&&r.portal==='carved'
   place('Keep@'+[w,gate||front,f,blind,entry,H,ornate,r.fortified,r.towerWindows,f===r.floors-1],()=>K.keepWall(w/2,gate||front,f,blind,entry&&!ornate,H))
   if(ornate)place('Archivolt@keep'+H,()=>K.shape(g=>gothic.portal(g,K,1.56,H-.58,Math.min(H*.305,1.41),1)))
   return
  }
  // A single glass light can occupy several consecutive automatic bays.
  // Keep subdivisions on grid lines so a later manual edit is local.
  // Ignore explicit work and link bearings. A three-bay run gets a
  // centred triplet, while even runs use pairs of two-metre bays.
  const traced=!hall&&r.wingWindows==='tracery'&&H>=4
  const free=b=>b&&!b.authored&&!b.abut&&!b.portal&&['window','brace'].includes(b.kind)
  let previousLight=false
  for(let i=0;i<run.length;){
   const a=run[i],door=a.kind==='door',n=run.length-i
   let count=1
   if(a.portal&&n>=2&&run[i+1].portal)count=2
   else if(traced&&free(a)&&free(run[i+1])){
    count=free(run[i+2])&&!free(run[i+3])?3:2
   }
   else if(!door&&a.kind!=='wall'&&!a.authored&&!a.abut&&hall){
    while(count<3&&count<n&&!run[i+count].authored&&!run[i+count].abut&&!['door','wall'].includes(run[i+count].kind))count++
   }
   const mid=locate(a,count),span=count*2
   const light=!door&&!a.abut&&(a.kind==='window'||(hall||traced&&count>1)&&a.kind==='brace'&&!a.authored)
   const rich=H>=8&&count>1&&!traced,kind=light?'Lancet':door?'Transept':'Ashlar'
   const corners=returns(run.slice(i,i+count))
   // The radiant order opens out the full three-bay lights only.
   // Reserve a pier at each edge for the flying buttresses and respond
   // to the wider opening when solving the head against the vault.
   const radiant=order==='radiant'&&rich&&light&&count===3
   const radius=radiant?1.91:traced&&light&&count===3?1.49:rich?Math.min(span*.29,1.73):count>1?1.23:door?.646:.49
   const rise=rich?2.34:Math.min(H*.205,1.46)
   const height=vaulted&&(light||barrel&&door)?vaulted.headroom(mid,rot,radius,rise,rich):H
   const key=kind+'@'+[H,span,rich,!!f,...corners]+(traced&&count===3?',triplet':'')+(radiant?',radiant':order&&rich&&light?',slender':'')+(height<H?'@head'+height:'')
   put(f,key,...mid,z,rot,()=>K.shape(g=>{
    if(light||door){
     g.lancet(0,0,0,span,height,radius,door?0:rich?2.15:.82,rise,light,rich)
     if(height<H)g.wall([[-count,height],[count,height],[count,H],[-count,H]],0,rich?.78:.44)
     if(radiant){
      // A second, recessed order around the inner reveal. The spring
      // point and moulding share the actual cut of the lancet.
      const spring=height-.88-rise
      const arch=pointed(0,spring,radius,rise,32)
      const line=d=>[[-radius-d,2.15],...Array.from({length:33},(_,j)=>arch(j,d)),[radius+d,2.15]]
      reveal(g,line(.235),.78,K.trim,K.gold)
      g.box(0,.859,1.949,4.791,.482,.214,K.trim)
      g.box(0,.894,1.863,4.608,.361,.096,K.C.edge,'Pigment')
     }
    }else g.wall([[-count,0],[count,0],[count,H],[-count,H]],0,.44)
    // Ashlar base and string course wrap each bay without blocking a door.
    if(!door){
     g.box(0,.08,f?-.015:-.185,span,.59,f?.48:.65,K.trim)
     if(!f)g.box(0,.068,.441,span,.724,.123,'f1deba')
    }else g.box(0,.03,-.143,span,.994,.161,K.trim)
    g.box(0,.122,H-.26,span,.662,.231,K.trim)
    g.box(0,-.187,H-.19,span,.114,.067,K.gold,'Metal')
   },corners),course(mid))
   // Only consecutive full-width lancets leave a pier wide enough
   // for a hanging. A painted door or an oriel splits the run.
   const fullLight=barrel&&barrel.style==='painted'&&rot%180&&light&&count===3
   if(fullLight&&previousLight)put(f,'Hanging@'+barrel.bed,...locate(a,0),z,(rot+180)%360,
    ()=>K.shape(g=>wagon.hanging(g,K,barrel)))
   previousLight=fullLight
   if(grand&&i>0&&count>=2&&!gable&&!a.abut&&!run[i-1].abut&&!port?.portal?.every((v,k)=>v===a.a[k]))
    put(f,'Buttress@'+H+(order?','+order:''),...locate(a,0),z,rot,()=>K.rib(H,order))
   else if(!i||count>1){
    const before=previous.get([f,...a.a].join())
    const turn=before&&(rot-before.rot+360)%360
    // The oriel carries its own paired jambs. At a re-entrant corner
    // the two inside planes miss one another by a full wall thickness.
    if(before?.kind!=='oriel')put(f,'Quoin@'+[H,turn],...locate(a,0),z,rot,()=>K.shape(g=>{
     if(turn===270){
      const line=(z,p)=>[[-.51-p,-.106-p,z],[.129+p,-.106-p,z],[.129+p,.51+p,z],
       [-.427-p,.51+p,z],[-.51-p,.427+p,z]]
      g.loft(line(.012,0),line(H-.025,0),'Stone',K.trim)
      for(const h of [0,H-.386])g.loft(line(h,.041),line(h+.362,.041),'Stone','ebd8bc')
     }else{
      g.box(0,.018,0,.409,.594,H,K.trim)
      for(const h of [0,H-.39])g.box(0,.018,h,.594,.716,.367,'f2dfc1')
     }
    }))
   }
   i+=count
  }
 }
 while(remaining.size){
  let e=remaining.values().next().value
  while(remaining.has(follow(e,e.a.map((a,i)=>2*a-e.b[i]))))e=follow(e,e.a.map((a,i)=>2*a-e.b[i]))
  const run=[]
  while(remaining.delete(e)){
   grouped.add(e);run.push(e);e=follow(e,e.b)
  }
  decorate(run)
 }
 if(room){
  const {x,y,D,R}=room
  if(barrel){
   put('Roof','Lining@wagon'+[R,D,H,r.vault],x,y,0,0,()=>K.shape(g=>wagon.lining(g,K,barrel)))
   const rib=(offset,end=false)=>put('Roof','Vault@hallFrame'+[R,H,r.vault,end],x,y+offset,0,0,
    ()=>K.shape(g=>wagon.truss(g,K,barrel,end)))
   rib(1.31-D,true)
   for(let i=-barrel.count;i<=barrel.count;i++)rib(i*4.5)
   rib(D-1.31,true)
  }else if(vaulted){
   const {count,q}=vaulted
   const polygon=[[-R,-q],[R,-q],[R,q],[-R,q]]
   for(let i=0;i<count;i++)
    put('Roof','Vault@hall'+[R,q,H,r.vault,!!i,r.ribFinish||'classic'],x,y-D+(2*i+1)*q,0,0,()=>K.shape(g=>vault(g,K,polygon,H,r.vault,!!i,false,r.ribFinish)))
  }
  // Anchor the tie in the two walls at this station, even in a side
  // extension. Each pendant ends on its tie and hides with the roof.
  let daisY
  const lighting=r.hallLight||'classic'
  const paired=lighting==='lanterns'||(lighting==='classic'&&barrel)
  const scale=Math.min(1,H/14)
  const beam=(station,light=false)=>{
   if(paired&&light){
    const pair=barrel||{scale,lampZ:Math.min(5.78,H*.411),count:Math.floor((D-4)/4.5),
     anchor:u=>vaulted?vaulted.anchor(u,station):H-.64}
    const heights=pair.anchor?[-1,0,1].map(i=>pair.anchor(4.18+i*.88*scale)):[]
    put('Roof','Chandelier@paired'+[room.R,H,r.vault,...heights],x,station,0,0,()=>K.shape(g=>wagon.pendants(g,K,pair)))
    // Approximate the bounced light above each pair of adjacent lanterns.
    // Group by twos so a long row needs only four lights near the camera.
    const row=Math.round(Math.abs(station-y)/4.5)
    if(row%2){
     const center=station+(row<pair.count?Math.sign(station-y)*2.25:0)
     const k=pair.scale
     for(const s of [-1,1])lamps.push([x+s*4.18,center,pair.lampZ+1.54*k,'warm',155*k*k,'pendant'])
    }
   }else if(light){
    // The floor-mounted armillary reaches past head height. Hang a
    // shallow wheel above it instead of passing a pendant through it.
    const high=daisY!==undefined&&Math.abs(station-daisY)<4.72
    const sun=crowned&&lighting==='classic'
    const anchor=barrel?H-.18-1.255*scale:vaulted?H-.34:H-.64
    const lamp=sun?'@sunburst':'@'+lighting
    put('Roof','Chandelier@'+[H,anchor,high]+lamp,x,station,0,0,()=>K.chandelier(H,high,sun,lighting,anchor))
    if(lighting==='classic')lamps.push([x,station,3.74,'warm',38])
    else lamps.push([x,station,Math.min(6.29,H*.409),lighting==='crystal'?'crystal':'warm',93*scale*scale,'pendant'])
   }
   if(vaulted)return
   const row=levelsAt(station)
   let a=Math.floor((x+at[0])/2),b=a
   while(row.has(a-1))a--
   while(row.has(b+1))b++
   const mid=a+b+1-at[0],R=b+1-a
   put('Roof','Hammerbeam@'+R,mid,station,H,0,()=>K.shape(g=>{
    g.box(0,0,-.64,R*2-.072,.57,.52,'cc8951','Chestnut')
    g.box(0,0,-.153,R*2-.088,.612,.091,'f0bd79','Chestnut')
    for(const s of [-1,1]){
     g.bar([s*(R-.52),0,-4.57],[s*(R-4.5),0,-.43],.398,.504,'dc9c60','Chestnut')
     g.box(s*(R-.55),0,-4.77,.69,.79,4.59,K.trim)
     for(const h of [-4.96,-1.06])g.box(s*(R-.55),0,h,.868,.89,.229,'edd5ad')
    }
   }))
  }
  function levelsAt(station){
   const v=Math.floor(-(station+at[1])/2)
   return new Set(spec.cells.filter(c=>c[1]===v).map(c=>c[0]))
  }
  const use=r.hallUse||'classic'
  // Keep the transverse passage between the side entrances clear. The
  // north end still has a route behind the plinth, even in a short room.
  if(use==='classic')daisY=y
  else if(use!=='open'){
   const end=y+D
   const passage=spec.doors.some(d=>d.center[1]>at[1]+end-8&&Math.abs(d.center[0]-at[0]-x)<4)
   if(passage){
    // Leave clearance on both sides of the last hanging instrument
    // when a new row of tables first fits below it.
    const last=Math.floor((D-4)/4.5)*4.5
    const depth=Math.min(2.5,D-last-2.42),r=Math.min(H*.115,depth-.81)
    put('Roof','SuspendedOrrery@'+[H,r],x,end-depth,0,0,()=>K.shape(g=>{
     const z=H*.343
     g.band(0,0,z,.047,H-z-.08,K.gold,'Metal',8)
     K.armillary(g,z,r)
    }))
   }else daisY=end-4.5
   put(0,'AisleRose',x,y,0,0,()=>K.shape(g=>hallWork.medallion(g,K)))
   const bay=hallWork.standardBay(out,room,H)
   if(bay)put('Roof','Standards@'+[R,H,...bay,!!barrel],x,end-1.55,0,0,()=>K.shape(g=>hallWork.standards(g,K,...bay,H,barrel)))
  }
  if(daisY!==undefined)put(0,'Dais',x,daisY,0,0,K.dais)
  beam(y)
  for(let j=4.5;j<=D-4;j+=4.5)for(const sign of [-1,1]){
   const station=y+sign*j
   if(use==='classic')put(0,'Banquet',x,station,0,0,K.feast)
   else if(use!=='open'){
    const seats=use==='assembly'
    put(0,seats?'Assembly':'Banquet@dining',x,station,0,0,()=>K.shape(g=>seats?hallWork.chairs(g,K):hallWork.settings(g,K)))
   }
   beam(station,true)
  }
 }
}
// Reserve an uninterrupted dining floor, independent of projecting
// wings. The stair, chimney and partition bays are never table seats.
function banquetRoom({cells,levels,chimneys,wall,flights}){
 const {at}=bounds(cells),free=new Set(cells.map(([x,y])=>x+','+y))
 for(const {x,y} of chimneys)free.delete(x+','+y)
 for(const {cut} of flights)for(const [x,y] of cut)free.delete(x+','+y)
 for(const e of wall)if(!e.outer&&!e.f)free.delete(e.x+','+e.y)
 const widths=[]
 let best
 for(let y=0;y<levels[0].rows.length;y++){
  for(let x=0;x<levels[0].rows[y].length;x++){
   widths[x]=free.has(x+','+y)?(widths[x]||0)+1:0
   let D=widths[x]
   for(let R=1;R<=x+1&&D>=10;R++){
    D=Math.min(D,widths[x+1-R])
    if(R<9||D<10)continue
    const u=2*(x+1)-R-at[0],v=D-2*(y+1)-at[1]
    const score=R*D-.01*Math.hypot(u,v)
    if(!best||score>best.score)best={x:u,y:v,R,D,score}
   }
  }
 }
 return best
}
module.exports={lanternGate,gateDrums,contact,resolve,toPlan,validatePlan,connections,fit,size,types,names,fixed,bounds}
