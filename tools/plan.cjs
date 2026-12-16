// The editor, the CLI and recipes use the same compiler. No browser dependencies.
const {stack,pierce,masonry}=require('./hearth.cjs')
const {turret}=require('./turret.cjs')
const {frame}=require('./frame.cjs')
const components=require('./components.cjs')
const {hip}=require('./hip.cjs')
const dirs={S:[0,1],E:[1,0],N:[0,-1],W:[-1,0]},names=Object.keys(dirs)
const kinds=['wall','brace','door','window','hatch','oriel']
const key=(x,y)=>x+','+y
const id=(f,x,y,s)=>[f,x+(s==='E'?1:0),y+(s==='S'?1:0),'EW'.includes(s)?'V':'H'].join('/')
// One character per grid cell, including the highest masonry storeys.
const heights='.123456789ABC'
const fixedHeight=ch=>Math.max(0,heights.indexOf(ch))
const has=(rows,x,y)=>/^[#1-9ABC]$/.test(rows[y]?.[x])
const {normalize,bridgeAt,underside}=require('./bridge.cjs')
const rawHeight=(r,x,y)=>r.rows[y]?.[x]==='#'?r.floors:fixedHeight(r.rows[y]?.[x])
const heightAt=(r,x,y)=>bridgeAt(r,x,y)?r.floors:rawHeight(r,x,y)
function onFloor(r,f,x,y){
 const b=bridgeAt(r,x,y)
 return b?f>=(b.floor??1)&&f<r.floors:rawHeight(r,x,y)>f
}
const mask=(r,f,only=false)=>r.rows.map((row,y)=>[...row].map((_,x)=>(only?heightAt(r,x,y)===f+1:onFloor(r,f,x,y))?'#':'.').join(''))
const loc=(x,y,s)=>[x,y,s].join('/')
const signature=e=>loc(e.x,e.y,e.side)
function expect(ok,message){if(!ok)throw Error(message)}
function trace(rows){
 const cells=[],edges=[],sides=new Map()
 for(let y=0;y<rows.length;y++)for(let x=0;x<rows[y].length;x++)if(has(rows,x,y)){
  cells.push([x,y])
  const corners=[[2*x,-2*y-2],[2*x+2,-2*y-2],[2*x+2,-2*y],[2*x,-2*y]]
  names.forEach((side,i)=>{
   const [u,v]=dirs[side],outer=!has(rows,x+u,y+v)
   const item={x,y,side,outer,a:corners[i],b:corners[(i+1)%4],rot:90*i}
   if(outer)edges.push(item)
   sides.set([x,y,side].join('/'),item)
  })
 }
 return {cells,edges,sides}
}
function connect(cells,allow,found=new Set()){
 const todo=[cells[0]]
 for(let i=0;i<todo.length;i++){
  const [x,y]=todo[i],k=key(x,y)
  if(found.has(k))continue
  found.add(k)
  for(const [s,[u,v]] of Object.entries(dirs))if(allow(x,y,s,x+u,y+v))todo.push([x+u,y+v])
 }
 return found.size
}
function regions(rows,cells=trace(rows).cells){
 const groups=[],seen=new Set()
 for(const cell of cells)if(!seen.has(key(...cell))){
  const part=new Set()
  connect([cell],(x,y,s,u,v)=>has(rows,u,v),part)
  for(const k of part)seen.add(k)
  groups.push(cells.filter(p=>part.has(key(...p))))
 }
 return groups
}
function run(edges,e){
 const line=edges.filter(p=>!p.attach&&p.side===e.side&&('NS'.includes(e.side)?p.y===e.y:p.x===e.x))
 const t=p=>'NS'.includes(e.side)?p.x:p.y
 let lo=t(e),hi=lo
 while(line.some(p=>t(p)===lo-1))lo--
 while(line.some(p=>t(p)===hi+1))hi++
 return line.filter(p=>t(p)>=lo&&t(p)<=hi)
}
function validEdge(e){
 return Array.isArray(e)&&e.length===3&&Number.isInteger(e[0])&&Number.isInteger(e[1])&&names.includes(e[2])
}
function canLight(r,[x,y,s]){
 const n=heightAt(r,x,y),[u,v]=dirs[s]
 if(!n)return false
 for(const j of [-1,0,1]){
  const i=x+j*v,k=y-j*u
  if(heightAt(r,i,k)!==n||heightAt(r,i-u,k-v)!==n||heightAt(r,i+u,k+v)>=n)return false
 }
 return true
}
function prepare(input){
 if(input?.kind==='building')input=require('./masonry.cjs').toPlan(input)
 expect(input&&typeof input==='object'&&!Array.isArray(input),'Use a plan object.')
 const recipe={family:'village',version:1,name:'My house',rows:null,storeyHeight:3,floors:1,pitch:48,curve:20,bow:0,bias:0,wonk:0,jetty:0,jetties:[],bridges:[],bend:0,bendAxis:'X',relative:false,front:'S',loft:false,bays:[],stair:'auto',dormers:[],gables:[],hearths:[],turrets:[],roofStyles:[],
  doorStyles:[],shutters:'open',lining:'plaster',skirting:true,ceiling:'boards',palette:'natural',storybook:false,
  ...components.defaults,overrides:{},postWidth:23,studWidth:15,joistWidth:11,girderWidth:24}
 if(input.stone)Object.assign(recipe,require('./tower-profile.cjs').defaults,{stone:'ashlar',type:'plain',rooms:{},turretRooms:{},fortified:false,facing:[1,-1],phase:0,ports:[],abutments:[]})
 else if(input.ports||input.abutments)Object.assign(recipe,{ports:[],abutments:[]})
 if(input.stone)for(const field of ['hallUse','hallLight','ribFinish','hallGable','hallCrest','wingWindows','wingFit','hallFront','gateFront','gateCourt','crownStyle','keepRoof'])if(Object.hasOwn(input,field))recipe[field]=input[field]
 if(Object.hasOwn(input,"ridgeWidth"))recipe.ridgeWidth=input.ridgeWidth
 for(const k of Object.keys(input))expect(Object.hasOwn(recipe,k),'Unknown field '+k)
 expect(input.family===undefined||typeof input.family==='string'&&Object.hasOwn(components.families,input.family),'Choose village or starfall for the family.')
 Object.assign(recipe,components.families[input.family||'village'],input)
 components.validate(recipe)
 if(recipe.stone)require('./masonry.cjs').validatePlan(recipe)
 const {version,name,rows,floors,bays,stair,dormers,gables,loft,front,jetty}=recipe
 expect(version===1,'Use plan version 1.')
 expect(typeof name==='string'&&name.trim()&&name.length<=56,'Use a name of 1–56 characters.')
 expect(Array.isArray(rows)&&rows.length>0&&rows.length<=24&&rows.every(r=>typeof r==='string'&&r.length===rows[0].length&&/^[.#1-9ABC]{1,24}$/.test(r)),'Use up to 24 equal rows with #, digits 1–9, A–C or dots.')
 expect(Number.isInteger(floors)&&floors>=1&&floors<=(recipe.stone?12:6),recipe.stone?'Choose 1–12 storeys.':'Choose 1–6 storeys.')
 expect(!rows.some(r=>[...r].some(k=>fixedHeight(k)>floors)),'A wing is taller than the selected storey count.')
 for(const [k,lo,hi] of [['storeyHeight',3,recipe.stone?16.6:6],['pitch',28,60],['curve',0,100],['bow',0,100],['bend',-20,20],['bias',-50,50],['wonk',0,100],['jetty',0,80],['postWidth',18,28],['studWidth',8,21],['joistWidth',7,18],['girderWidth',16,36]])
  expect(Number.isFinite(recipe[k])&&recipe[k]>=lo&&recipe[k]<=hi,k+' must be between '+lo+' and '+hi+'.')
 expect(typeof recipe.relative==='boolean'&&['X','Y'].includes(recipe.bendAxis),'Choose X or Y for bendAxis and true or false for relative.')
 expect(Array.isArray(recipe.jetties),'Use a list of jetty faces.')
 expect(typeof loft==='boolean'&&names.includes(front),'Use true or false for loft and a compass point for front.')
 expect(!jetty||floors>1,'Add an upper storey before projecting it.')
 expect(Array.isArray(bays)&&Array.isArray(gables)&&Array.isArray(dormers),'Use lists for bays, gables and dormers.')
 const {hearths,turrets,roofStyles}=recipe
 expect([hearths,turrets,roofStyles].every(Array.isArray),'Use lists for hearths, turrets and roofStyles.')
 for(const [key,choices] of Object.entries({shutters:['open','closed','folded','none'],lining:['plaster','panels','exposed'],ceiling:['boards','lime'],palette:['natural','tudor','blue','clay','heather','copper']}))
  expect(choices.includes(recipe[key]),'Choose '+choices.join(', ')+' for '+key+'.')
 expect(typeof recipe.skirting==='boolean'&&typeof recipe.storybook==='boolean','Use true or false for skirting and storybook.')
 expect(Array.isArray(recipe.doorStyles),'Use a list for doorStyles.')
 recipe.bridges=normalize(recipe,rawHeight)
 return recipe
}
function solve(input){
 const recipe=prepare(input)
 const {rows,floors,bays,stair,dormers,gables,loft,front,jetty,hearths,turrets,roofStyles}=recipe
 const levels=[],roofs=[],lights=[],custom=new Map(),inner=[],doors=[],wall=[]
 for(let f=0;f<floors;f++){
  const occupied=mask(recipe,f),deck=trace(occupied),exposure=mask(recipe,f,true)
  const {cells,edges}=deck
  expect(cells.length,f?'Leave at least one square at full height or reduce Storeys.':'Paint a few floor squares to start.')
  const groups=regions(occupied,cells)
  expect(groups.length===1||recipe.bridges.some(b=>b.floor>f)&&groups.every(g=>g.some(p=>heightAt(recipe,...p)>f+1)),f?'Join the separate wings on floor '+(f+1)+'.':'Join the islands with floor squares or erase the separate section.')
  expect(new Set(edges.map(e=>key(...e.a))).size===edges.length,'Two corners touch at a point. Fill one adjoining square to join them.')
  levels.push({...deck,rows:occupied,groups})
  // Solve each independent roof, including separate wings of equal height.
  const todo=new Set(trace(exposure).cells.map(p=>key(...p)))
  while(todo.size){
   const queue=[todo.values().next().value.split(',').map(Number)]
   const region=new Set()
   for(let i=0;i<queue.length;i++){
    const [x,y]=queue[i],k=key(x,y)
    if(!todo.delete(k))continue
    region.add(k)
    for(const [u,v] of Object.values(dirs))if(todo.has(key(x+u,y+v)))queue.push([x+u,y+v])
   }
   const top=trace(rows.map((r,y)=>[...r].map((_,x)=>region.has(key(x,y))?'#':'.').join('')))
   expect(new Set(top.edges.map(e=>key(...e.a))).size===top.edges.length,'Separate the two roof corners with another square.')
   for(const e of top.edges){
    const [u,v]=dirs[e.side]
    e.attach=heightAt(recipe,e.x+u,e.y+v)>f+1
   }
   roofs.push({...top,level:f+1,lights:[]})
  }
 }
 const {cells,edges}=levels[0]
 const [nx,ny0]=dirs[front],ny=-ny0
 const project=p=>p[0]*nx+p[1]*ny
 const line=Math.max(...edges.map(e=>project(e.a)))
 const jet=e=>e.side===front&&project(e.a)===line
 expect(!jetty||levels[1].edges.some(jet),'The selected face needs a second storey along its outside edge.')
 // A jetty is one straight, exposed run. A zero entry cancels an
 // inherited projection on just that face. Resolve once for all upper decks.
 const overrides=new Map()
 for(const it of recipe.jetties){
  expect(Array.isArray(it)&&it.length===4&&validEdge(it.slice(0,3))&&Number.isFinite(it[3])&&it[3]>=0&&it[3]<=80,'Use [x,y,side,cm] for a jetty, with 0–80 cm of projection.')
  const e=levels[1]?.sides.get(loc(...it))
  expect(e?.outer,'Choose a straight outside wall on the first upper floor.')
  for(const p of run(levels[1].edges,e)){
   expect(!overrides.has(signature(p)),'Choose one jetty depth per straight wall.')
   overrides.set(signature(p),it[3])
  }
 }
 const faces=[]
 for(const [i,level] of levels.entries())if(i){
  const done=new Set()
  for(const e of level.edges){
   if(done.has(e))continue
   const group=run(level.edges,e)
   for(const p of group)done.add(p)
   const [u,v]=dirs[e.side]
   const open=group.every(p=>!heightAt(recipe,p.x+u,p.y+v))
   const clear=group.every(p=>[p.a,p.b].every(q=>!level.edges.some(t=>
    t.rot!==p.rot&&(key(...t.b)===key(...q)&&(p.rot-t.rot+360)%360===270||key(...t.a)===key(...q)&&(t.rot-p.rot+360)%360===270))))
   const d=overrides.get(signature(e))??(jet(e)?jetty:0)
   expect(!d||open&&clear,'Project a clear outside face between two outward corners, away from lower roofs.')
   if(i===1&&open&&clear)faces.push({anchor:[e.x,e.y,e.side],edges:group.map(signature),depth:d})
   for(const p of group)p.offset=d/100
  }
 }
 if(recipe.stone)levels[0].core=require('./tower-fit.cjs').findCore(recipe,levels)
 if(recipe.ports)require('./masonry.cjs').connections(recipe,levels)
 for(const roof of roofs)roof.style={relative:recipe.relative,pitch:recipe.pitch,curve:recipe.curve,bow:recipe.bow,bias:recipe.bias,wonk:recipe.wonk}
 for(const change of roofStyles){
  const fields={pitch:[28,60],curve:[0,100],bow:[0,100],bias:[-50,50],wonk:[0,100]}
  expect(change&&Array.isArray(change.at)&&change.at.length===2&&change.at.every(Number.isInteger),'Each roof override needs at: [x,y].')
  const roof=roofs.find(r=>r.cells.some(c=>key(...c)===key(...change.at)))
  expect(roof&&!roof.anchor,'Choose one occupied anchor per roof.')
  roof.anchor=change.at
  for(const [k,v] of Object.entries(change))if(k!=='at'){
   if(k==='relative'){expect(typeof v==='boolean','Use true or false for relative.');roof.style.relative=v;continue}
   expect(Object.hasOwn(fields,k)&&Number.isFinite(v)&&v>=fields[k][0]&&v<=fields[k][1],'Check this wing’s roof setting: '+k)
   roof.style[k]=v
  }
 }
 const find=(it,label)=>{
  expect(validEdge(it),'Use [x,y,side] for '+label+'.')
  const region=roofs.find(s=>s.edges.some(e=>signature(e)===it.join('/')&&!e.attach))
  expect(region,'Choose an exposed roof edge for the '+label+'.')
  return [region,region.edges.find(e=>signature(e)===it.join('/'))]
 }
 for(const it of gables){
  const [region,e]=find(it,'gable')
  const group=run(region.edges,e)
  expect(!e.gable,'This entire run is already gabled.')
  for(const p of group)p.gable=true
 }
 for(const roof of roofs){
  for(const e of roof.edges.filter(s=>s.gable)){
   expect(!roof.edges.some(p=>p.gable&&p.rot!==e.rot&&key(...p.a)===key(...e.b)),'Gables cannot share a corner. Leave the adjoining run hipped.')
  }
  expect(roof.edges.some(e=>!e.gable&&!e.attach),'Keep a pitched side on each roof.')
 }
 for(const it of dormers){
  const [region,e]=find(it,'dormer')
  expect(!region.lights.includes(e),'Duplicate dormer.')
  expect(!e.gable,'Choose a sloping side for a dormer, or turn off the gable.')
  expect(canLight(recipe,it),'A dormer needs three straight bays backed by two rows of the same height.')
  region.lights.push(e);lights.push(e)
 }
 for(const [i,it] of bays.entries()){
  const label='Bay '+(i+1)+' · '
  expect(Array.isArray(it)&&it.length===5,label+'use [floor, x, y, side, kind].')
  const [f,x,y,s,k]=it,e=levels[f]?.sides?.get(loc(x,y,s))
  expect(Number.isInteger(f)&&f>=0&&f<floors,label+'floor is outside the house.')
  expect(validEdge([x,y,s])&&e,label+'pick a filled square on this floor and N, E, S or W.')
  const [a,b]=dirs[s]
  const lane=bridgeAt(recipe,x+a,y+b)
  expect(!lane||f>=lane.floor||['wall','brace','window'].includes(k),label+'Keep the bridge bearings clear of projections and entrances.')
  expect(kinds.includes(k),label+'choose '+kinds.join(', ')+'.')
  expect(e.outer||!['window','hatch','oriel'].includes(k),label+'windows and hatches need an outside edge.')
  expect(!e.outer||k!=='door'||!f,label+'outside doors need the ground floor.')
  const [dx,dy]=dirs[s]
  expect(!e.outer||f===0||heightAt(recipe,x+dx,y+dy)!==f||['brace','wall'].includes(k),label+'a lower roof meets this wall. Keep this bay solid.')
  expect(!e.portal||k==='door',label+'Keep the linked entrance clear.')
  expect(!e.abut||k==='wall',label+'A link roof meets this bay.')
  const code=id(f,x,y,s)
  expect(!custom.has(code),label+'this edge already has a bay.')
  custom.set(code,k)
  if(!e.outer)inner.push({...e,f,kind:k})
  if(e.outer&&k==='door')doors.push(e)
 }
 const reserved=new Map(),towers=[]
 for(const it of hearths){
  expect(Array.isArray(it)&&it.length===4,'A hearth needs [floor,x,y,back edge].')
  const [f,x,y,s]=it,n=heightAt(recipe,x,y)
  expect(validEdge([x,y,s])&&Number.isInteger(f)&&f>=0&&f<n,'Pick an occupied storey for each hearth.')
  expect(!bridgeAt(recipe,x,y),'A chimney needs a grounded wall away from the bridge.')
  const k=key(x,y)
  if(!reserved.has(k))reserved.set(k,{x,y,side:s,fires:[],n})
  const st=reserved.get(k)
  expect(st.side===s&&!st.fires.includes(f),'Use one backing edge per chimney and one hearth per floor.')
  expect(st.fires.length<4,'One 2 m bay fits four flues. Use a second stack for additional hearths.')
  st.fires.push(f)
  for(let i=0;i<n;i++){
   const k=id(i,x,y,s)
   expect(!custom.has(k)||['wall','brace'].includes(custom.get(k)),'Choose a solid backing for the chimney, clear of doors and windows.')
   const back=levels[i].sides.get(loc(x,y,s))
   expect(!back.portal,'Keep chimneys clear of linked entrances.')
   if(back.outer)custom.set(k,'wall')
  }
 }
 for(const it of turrets){
  expect(validEdge(it),'A turret needs [x,y,side].')
  const [x,y,s]=it,n=heightAt(recipe,x,y),e=levels[n-1]?.sides.get(loc(x,y,s))
  expect(n>1&&e?.outer&&!bridgeAt(recipe,x,y),'Place the turret on an outside upper wall.')
  expect(!reserved.has(key(x,y))&&!e.offset,'Keep turrets clear of chimneys and jettied edges.')
  const [u,v]=dirs[s]
  for(const i of [1,2])for(const j of [-1,0,1]){
   expect(!heightAt(recipe,x+u*i+j*v,y+v*i-j*u),'Leave two clear rows outside the turret, including both flanks.')
  }
  const k=id(n-1,x,y,s)
  expect(!e.portal&&!e.abut,'Keep turrets clear of crossings.')
  expect(!custom.has(k),'Reset the upper bay to Auto before adding a turret.')
  expect(!towers.some(p=>Math.hypot(p.x+dirs[p.side][0]-x-u,p.y+dirs[p.side][1]-y-v)<1.6),'Leave a bay between turrets.')
  towers.push({...e,f:n-1});custom.set(k,'turret')
 }
 const last=floors-1+(loft?1:0),top=levels.at(-1)
 function connected(cut,f){
  const skip=new Set(cut.map(c=>key(...c))),level=levels[Math.min(f,floors-1)]
  return level.groups.every(group=>{
   const rooms=group.filter(([x,y])=>!skip.has(key(x,y)))
   return rooms.length>0&&rooms.length===connect(rooms,(x,y,s,u,v)=>{
    const k=custom.get(id(f,x,y,s))
    return has(level.rows,u,v)&&!skip.has(key(u,v))&&(!k||k==='door')
   })
  })
 }
 expect(stair==='auto'||validEdge(stair),'Set stair to "auto" or [x,y,direction].')
 expect(last>0||stair==='auto','A single storey has no stairs.')
 const options=[],turns=require('./campus-stair.cjs').turns(recipe.storeyHeight)
 if(last>0&&!levels[0].core){
  for(const [x,y] of top.cells)for(const [s,[u,v]] of Object.entries(dirs)){
   const requested=stair==='auto'||stair.join('/')===loc(x,y,s)
   if(!requested&&levels[1]?.groups.length===1)continue
   const strip=[-1,0,1,2].map(i=>[x+i*u,y+i*v])
   if(!strip.every(p=>has(top.rows,...p)&&!bridgeAt(recipe,...p)))continue
   if(strip.some(([a,b])=>levels.some(l=>names.some(s=>l.sides.get(loc(a,b,s))?.portal))||reserved.has(key(a,b))||towers.some(p=>p.x===a&&p.y===b)))continue
   const cut=strip.slice(1,3)
   if(cut.some(p=>bays.some(([f,a,b,dir,kind])=>{
     const [i,j]=dirs[dir]
     return (key(a,b)===key(...p)||key(a+i,b+j)===key(...p))&&(!levels[f].sides.get(loc(a,b,dir)).outer||!['wall','brace'].includes(kind))
   })))continue
   let score=s==='N'?3:s==='E'?2:0
   for(const [a,b] of cut)for(const side of [-1,1])if(!has(top.rows,a+v*side,b-u*side))score+=8
   if(loft){
    const {style}=roofs.at(-1)
    const supports=roofs.at(-1).edges.filter(e=>!e.gable)
    // Sample the centre line as the player rises and walks onto the landing.
    let min=Infinity
    for(let j=0;j<=24;j++){
     const t=j*.25,dist=turns?4-t:t,offset=turns?.425:0
     const px=x*2+1+(dist-1)*u-offset*v,py=-y*2-1-(dist-1)*v-offset*u
     const d=Math.min(...supports.map(({a,b})=>Math.max(0,Math.min(a[0],b[0])-px,px-Math.max(a[0],b[0]),Math.min(a[1],b[1])-py,py-Math.max(a[1],b[1]))))
     const slope=Math.tan(style.pitch*Math.PI/180),h=d*slope-(style.relative?slope*.85:1)*style.curve*.01*d/(1+d)
     min=Math.min(min,1.03+.15*slope+h-Math.min(h*.36,.01*((style.relative?h*style.bow*.34:style.bow)+.416*style.wonk))+Math.max(0,4-t)*recipe.storeyHeight/4)
    }
    if(min<1.90)continue
    score+=Math.min(min,3)*40
   }
   options.push({x,y,s,strip,cut,score,requested})
  }
 }
 const stairs=options.sort((a,b)=>b.score-a.score).find(o=>o.requested&&Array.from({length:last+1},(_,i)=>i).every(f=>connected(o.cut,f)))
 expect(!last||levels[0].core||stairs,stair!=='auto'?'This stair cannot fit. Select Auto stairs or choose another run.':loft?'The loft needs a deeper landing under the high roof. Raise the pitch, widen the wing or turn off the loft.':'Stairs need four clear squares in a line on every floor and a way back from the landing.')
 // A second-floor crossing may leave several separate first floors.
 // Give each one a stair shaft. Test the combined voids on every deck.
 const flights=stairs?[stairs]:[]
 if(!levels[0].core)for(const group of levels[1]?.groups||[]){
  const serves=o=>group.some(([x,y])=>x===o.x&&y===o.y)
  if(serves(stairs))continue
  const extra=options.find(o=>serves(o)&&Array.from({length:last+1},(_,i)=>i).every(f=>connected([...flights,o].flatMap(q=>q.cut),f)))
  expect(extra,'A high bridge needs a clear four-square stair run in each separate lower wing.')
  flights.push(extra)
 }
 const voids=flights.flatMap(o=>o.cut)
 const inRun=(x,y)=>voids.some(([a,b])=>a===x&&b===y)
 for(const e of edges)if(e.portal&&!doors.some(d=>d.portal===e.portal))doors.push(e)
 for(const group of levels[0].groups){
  const inside=e=>group.some(([x,y])=>e.x===x&&e.y===y)
  if(doors.some(inside)&&!(recipe.type==='hall'&&!doors.some(d=>d.side===front||!d.portal)))continue
  const choices=edges.filter(e=>inside(e)&&!bridgeAt(recipe,e.x+dirs[e.side][0],e.y+dirs[e.side][1])&&!reserved.has(key(e.x,e.y))&&!custom.has(id(0,e.x,e.y,e.side))&&!inRun(e.x,e.y))
  const fronts=choices.filter(jet)
  if(!fronts.length&&doors.some(inside))continue
  const entry=fronts[Math.floor(fronts.length/2)]||choices[0]
  expect(entry,'Add a ground-floor door or reset a bay for automatic entry.')
  doors.push(entry)
 }
 for(let f=0;f<floors;f++){
  for(const e of levels[f].edges){
   const {x,y,side}=e,[dx,dy]=dirs[side]
   let kind=custom.get(id(f,x,y,side))
   const lane=bridgeAt(recipe,x+dx,y+dy)
   if(lane&&f<lane.floor&&!kind)kind='brace'
   if(!kind)kind=!f&&doors.includes(e)?'door':inRun(x,y)||f&&heightAt(recipe,x+dx,y+dy)===f?'wall':(x+2*y+f+names.indexOf(side))%3===1?'brace':'window'
   wall.push({...e,f,authored:custom.has(id(f,x,y,side)),kind:e.portal?'door':e.abut?'wall':kind})
  }
  expect(connected(voids,f),'Floor '+(f+1)+' has an isolated area. Add a passage or move the stairs.')
 }
 wall.push(...inner)
 // A circular surround replaces two contiguous bays, including their common
 // post. Keep both wall records for the editor, footing and collision tests.
 const entryStyles=new Map()
 for(const item of recipe.doorStyles){
  expect(Array.isArray(item)&&item.length===4&&validEdge(item.slice(0,3))&&['square','arch','round','college'].includes(item[3]),'Use [x,y,side,arch / square / round / college] for each entrance.')
  const k=loc(...item)
  expect(doors.some(e=>signature(e)===k)&&!entryStyles.has(k),'Choose an existing exterior door once per style.')
  entryStyles.set(k,item[3])
 }
 for(const entry of doors){
  const style=entryStyles.get(signature(entry))||'arch'
  const e=wall.find(w=>!w.f&&signature(w)===signature(entry))
  if(style==='college'){
   const core=levels[0].core
   const outside=core&&(e.x<core.i||e.x>=core.i+core.R||e.y<core.j||e.y>=core.j+core.R)
   expect(recipe.stone&&outside&&recipe.storeyHeight===5&&e.authored&&!e.projected&&!e.portal&&!e.offset&&!recipe.bend,
    'Paint a ground-floor door on a straight masonry wing outside the tower, clear of links.')
   expect([e.a,e.b].every(p=>wall.some(q=>q!==e&&q.outer&&!q.f&&q.side===e.side&&!q.portal&&
    [q.a,q.b].some(v=>v[0]===p[0]&&v[1]===p[1]))),'Leave one straight bay either side of the college entrance.')
  }
  let start=e
  if(style==='round'){
   expect(!e.portal,'Keep the linked arch open.')
   const clear=p=>p.outer&&!p.f&&p.side===e.side&&['window','wall','brace'].includes(p.kind)&&!reserved.has(key(p.x,p.y))&&!inRun(p.x,p.y)
   const free=j=>!inner.some(w=>!w.f&&[w.a,w.b].some(p=>key(...p)===key(...j)))
   const next=free(e.b)&&wall.find(p=>clear(p)&&key(...p.a)===key(...e.b))
   const prev=free(e.a)&&wall.find(p=>clear(p)&&key(...p.b)===key(...e.a))
   expect(next||prev,'A round door needs a second straight bay, clear of stairs, partitions and other entrances.')
   start=next?e:prev
   const end=next||e
   end.skip=true
   for(const w of [start,end])Object.assign(w,{kind:'door',joint:start.b,style})
  }
  const center=style==='round'?start.b:[(e.a[0]+e.b[0])/2,(e.a[1]+e.b[1])/2]
  Object.assign(entry,{style,center})
  Object.assign(start,{style,center})
 }
 for(const e of wall)if(e.portal){
  e.center=e.portal
  const group=wall.filter(w=>w.portal===e.portal)
  if(group.length>1){e.joint=e.portal;e.skip=e!==group[0]}
  if(!e.f)for(const door of doors)if(door.portal===e.portal)door.center=e.portal
 }
 if(recipe.stone)require('./lookout.cjs').fit(recipe,levels,wall)
 return {recipe,cells,edges,levels,roofs,faces,wall,stairs,flights,doors,lights,line,last,chimneys:[...reserved.values()],towers}
}
function compile(input,pool){
 if(input?.kind==='campus')return require('./campus.cjs').compileCampus(input)
 const spec=solve(input),{recipe,cells,levels,roofs,wall,flights,doors,line,last}=spec
 const {floors,rows,loft,storeyHeight:H}=recipe
 const surfaces={},views=[],folds=[],plan=[],stacks=[],turretRooms=[]
 const ids=[]
 const put=(layer,part,x,y,z,turn=0,id)=>{
  ids.push(id);plan.push([layer,part,x,y,z,(turn+360)%360])
 }
 const stone=recipe.stone&&require('./masonry.cjs').fit(spec,pool,surfaces,put)
 const rails=spec.flights.length?require('./landing.cjs').landing(require('../models/local-meshes.json').Stair,H):null
 if(rails?.StairBase)Object.assign(surfaces,rails)
 else if(rails)surfaces.Stair=rails.Stair
 const builder=frame(surfaces,put,recipe)
 if(!stone)builder.footing(wall.filter(e=>!e.f&&e.outer))
 const cut=new Set(flights.flatMap(o=>o.cut).map(p=>key(...p)))
 for(let f=0;f<=last;f++){
  const layer='Floor'+f,base=f*H,level=levels[Math.min(f,floors-1)]
  if(!stone?.landing)for(const [x,y] of level.cells)if((!f||!cut.has(key(x,y)))&&!spec.chimneys.some(c=>x===c.x&&y===c.y))put(layer,'PlankFloor',2*x,-2*y-2,base)
  const top=f===floors
  const posts=f&&(!stone||top||level.edges.some(e=>e.offset))?builder.floor(level,f,top,wall.filter(e=>!e.outer&&e.f===f)):new Set()
  const boundary=top?level.edges:wall.filter(e=>e.f===f)
  for(const e of boundary){
   if(stone?.grouped.has(e))continue
   const {kind,outer}=e,{a,b,rot}=e.projected||e,[x,y]=a,dx=(b[0]-x)/2,dy=(b[1]-y)/2
   const offset=e.offset||0
   const slot=part=>components.bayId(part,f,e.x,e.y,e.side)
   const at=(part,t=0,h=0,o=0,r=0,group=layer)=>put(group,part,x+dx*t+dy*(o+offset),y+dy*t-dx*(o+offset),base+h,rot+r,slot(part)+(part==='Shutter'?(t<1?'/L':'/R'):''))
   if(top){at('Knee');continue}
   if(!f||!outer||stone)for(const p of [a,b])if((!e.joint||key(...p)!==key(...e.joint))&&!posts.has(key(...p))){
    posts.add(key(...p));put(layer,'Post',...p,base,rot,['Post',f,...p,...(f&&!outer?['inside']:[])].join('/'))
   }
   if(e.portal){
    if(!e.skip){
     const width=e.joint?4:2,name='Portal'+width
     surfaces[name]??=require('./college.cjs').kit({palette:'ashlar',sweep:0}).shape(g=>g.lancet(0,0,0,width,H,width===4?1.38:.63,0,Math.min(1.28,H*.19),false,false,.21))
     put(layer,name,...e.center,base,rot,slot('Portal'))
    }
    continue
   }
   const lancet=kind==='window'&&components.settings(recipe,slot('Window')).windowShape==='lancet'
   if(H>3&&!lancet){
    at(outer&&['window','oriel'].includes(kind)?'Clerestory':'UpperPanel',0,2.8)
    if(e.skip)at('UpperPost',0,2.8)
   }
   if(e.skip)continue
   const square=e.style==='square'||!outer,round=e.style==='round'
   at(({wall:'Wall',brace:'Brace',window:'Window',door:square?'Doorway':round?'RoundFrame':'ArchFrame',hatch:'Hatch',oriel:'Oriel',turret:'Doorway'})[kind])
   if(!outer){at('Plate',0,H);continue}
   if(kind==='door'){
    if(square)at('Door',.31,0,-.057)
    else if(round)at('RoundDoor',.862,0,-.205)
    else at('ArchDoor',.312,0,-.138)
    at('Stoop',round?2:1)
    const porch=components.settings(recipe,slot(square?'Doorway':round?'RoundFrame':'ArchFrame')).porch
    if(round||porch==='plain')at('Lantern',round?.395:0,2.12,.055)
    at('Herbs',round?.45:.07,-.30,.465,0,'Street')
   }
   if(kind==='window'){
    const {shutters,windowShape}=components.settings(recipe,slot('Window'))
    if(windowShape!=='square')continue
    if(shutters==='folded')at('Folded')
    if(['open','closed'].includes(shutters)){
     const open=shutters==='open'
     at('Shutter',.46,.99,.158,open?-128:0)
     at('Shutter',1.54,.99,.158,open?-52:180)
    }
   }
   if(kind==='hatch'){at('Awning',1);if(!f)at('InnSign',0,2.66)}
  }
  for(const stairs of spec.flights){
   const {s,cut:slots}=stairs,rot={N:0,W:90,S:180,E:270}[s]
   const [u,v]=dirs[s],dx=-v,dy=-u
   const [cx,cy]=slots[0],ax=cx*2+1-dx-u,ay=-cy*2-1-dy+v
   const place=(n,a,b,r)=>put(layer,n,ax+dx*a-dy*b,ay+dy*a+dx*b,base,rot+r)
   if(rails.StairBase){
    if(f<last)place(f?'Stair':'StairBase',0,0,0)
    if(f)place(f===last?'StairTop':'StairLanding',0,0,0)
    continue
   }
   if(f<last){
    place('Stair',0,0,0)
    // Only return into an actual side guard. The foot of the first
    // flight and all ends beside a wall terminate at the newel.
    for(const [j,end] of [[0,'Foot'],[1,'Head']]){
     if(!f&&!j)continue
     const landing=levels[Math.min(f+j,floors-1)],[sx,sy]=slots[j]
     for(const sign of [-1,1])if(has(landing.rows,sx+sign*dx,sy-sign*dy)){
      const rail='Rail'+end+(sign<0?'L':'R')
      surfaces[rail]=rails[rail]
      place(rail,0,0,0)
     }
    }
   }
   if(f){
    if(f===last){
     place('Guard',0,0,0)
     if(has(level.rows,cx+dx,cy-dy))place('Newel',2,0,0)
     if(has(level.rows,cx-dx,cy+dy))place('Newel',0,0,-90)
    }
    slots.forEach(([x,y],i)=>{
     if(has(level.rows,x+dx,y-dy))place('Guard',2,i*2,90)
     if(has(level.rows,x-dx,y+dy))place('Guard',0,i*2+2,270)
    })
   }
  }
 }
 for(const [i,b] of recipe.bridges.entries()){
  const part='Bridge'+(i+1)
  surfaces[part]=underside(b,H)
  put('Floor'+b.floor,part,0,0,0,0,['Bridge',b.floor,...b.at,b.axis].join('/'))
 }
 const paving=new Set()
 // The grid continues beneath the polygonal plinth. Otherwise the four
 // triangular spaces between the paving and the masonry show open sky.
 const core=levels[0].core
 if(core?.N)for(let x=core.i;x<core.i+core.R;x++)for(let y=core.j;y<core.j+core.R;y++){
  const a=Math.min(x-core.i,core.i+core.R-1-x),b=Math.min(y-core.j,core.j+core.R-1-y)
  if(Math.hypot(core.R-2*a,core.R-2*b)<=core.R||!has(levels[0].rows,x,y))continue
  paving.add(key(x,y));put('Street','Setts',2*x,-2*y-2,-.30)
 }
 // Continue each lane to the ends of the frontage, including the open
 // court before and beyond a wide or deeply recessed span.
 const street=cells.slice()
 if(core?.turret){
  const {dx,dy}=core.turret
  for(let u=-2;u<=2;u+=2)for(let d=core.R+1;d<=core.R+9;d+=2)
   street.push([Math.floor((core.at[0]+dy*u+dx*d)/2),Math.floor((-core.at[1]+dx*u-dy*d)/2)])
 }
 for(const b of recipe.bridges){
  const along=b.axis==='X'?0:1,across=cells.map(p=>p[1-along])
  for(let t=Math.min(...across);t<=Math.max(...across);t++)
   for(let i=0;i<b.length;i++)street.push(along?[t,b.at[1]+i]:[b.at[0]+i,t])
 }
 // Seat the projecting hall piers and porch on a full apron. The
 // standalone hall walk shares Layout's level entrance, without a step.
 const hall=recipe.stone&&recipe.type==='hall'
 const gate=spec.gateApron
 const margin=gate?3:hall&&H>=11.5?2:1
 // Enough walking room to see the towers from below. This extra
 // strip is preview paving. Layout supplies its own bridge and deck.
 if(gate)for(let t=0;t<=5;t++)for(const offset of gate.beacon?[-gate.beacon,gate.beacon,0]:[0])
  street.push([Math.floor((gate.at[0]+offset)/2),-gate.at[1]/2+t-4])
 for(const [x,y] of street)for(let i=x-margin;i<=x+margin;i++)for(let j=y-margin;j<=y+margin;j++){
  if(has(levels[0].rows,i,j)||paving.has(key(i,j)))continue
  paving.add(key(i,j));put('Street','Setts',i*2,-j*2-2,hall||gate?-.024:-.30)
 }
 for(const [i,region] of roofs.entries()){
  if(region.crowned)continue
  const {level,lights,edges}=region
  const projectors=level>1?levels[level-1].edges.filter(e=>e.offset):[]
  // Blend through the last bay. At an outside corner both independent
  // displacements apply, so the roof, fascia and wall returns coincide.
  const map=projectors.length?([x,y,z])=>{
   let dx=0,dy=0
   for(const e of projectors){
    const [u,v]=dirs[e.side],a=x-e.a[0],b=y-e.a[1]
    // Unit tangent runs from a to b on every compass face. Move the
   // entire gable thickness and mitre rigidly before tapering inboard.
   const d=a*u-b*v,t=a*v+b*u
    // Keep the carved tip and its frontmost compass boss on the same
    // projection as the verge (.38 + .631 + .080 metres at full width).
    if(d< -2||d>1.2||t< -1||t>3)continue
    const k=e.offset*Math.min(1,(2+d)/1.5,3*(1+t),3*(3-t))
    if(u&&Math.abs(dx)<k)dx=k*u
    if(v&&Math.abs(dy)<k)dy=-k*v
   }
   return [x+dx,y+dy,z]
  }:p=>p
  const raised=loft&&level===floors
  if(!raised)builder.head(edges.map(e=>({...e,a:map([...e.a,0]).slice(0,2),b:map([...e.b,0]).slice(0,2)})),H*level,'Roof','Wallplate'+i)
  const keyRoof=[level,...region.cells[0]].join('/')
  const verge=components.settings(recipe,'Verge/'+keyRoof)
  const flashing=components.settings(recipe,'Flashing/'+keyRoof)
  const dormerStyles=lights.map(l=>components.settings(recipe,['Dormer',level,l.x,l.y,l.side].join('/')))
  const result=hip(region.cells,edges,level,region.style.pitch,region.style.curve/100,lights,{...region.style,storeyHeight:H,bridges:level===floors?recipe.bridges:[],roofLift:recipe.roofLift,carving:flashing.carving,verge,flashing:{...flashing,roofKey:keyRoof,cover:components.settings(recipe,'Canopy/'+keyRoof).cover},dormerStyles,postWidth:verge.postWidth,studWidth:verge.studWidth,girderWidth:verge.girderWidth,beamBend:verge.beamBend,timberVariation:verge.timberVariation,storybook:recipe.storybook,postBend:verge.postBend,braceBend:verge.braceBend,lower:level<floors,knee:loft&&level===floors?.95:0})
  const prefix=i?'Wing'+i+'_':''
  region.profile=result.profile
  // Make sash origins usable in both Blender and glTF, with no parent offset.
  const pivots=new Map(result.views.flatMap(v=>v.hinges.map(h=>[h.leaf,map(h.pivot)])))
  for(const [name,m] of Object.entries(result.surfaces)){
   if(!m.faces.length)continue
   const origin=pivots.get(name)||[0,0,0]
   m.verts=m.verts.map(p=>map(p).map((n,k)=>n-origin[k]))
   surfaces[prefix+name]=m
   const dormer=name.match(/^Dormer(\d+)(Sash[LR])?$/)
   const lamp=dormer&&lights[Number(dormer[1])-1]
   const id=lamp?[(dormer[2]?'Sash':'Dormer'),level,lamp.x,lamp.y,lamp.side,...(dormer[2]?[dormer[2].at(-1)]:[])].join('/'):name+'/'+keyRoof
   put('Roof',prefix+name,...origin,0,id)
  }
  if(recipe.stone&&recipe.hallCrest){
   const crest=require('./ridge-lantern.cjs').hall(recipe,region,result.folds,result.surfaces.Canopy)
   if(crest){
    surfaces[prefix+'HallCrest']=crest
    put('Roof',prefix+'HallCrest',0,0,0,0,'HallCrest/'+keyRoof)
   }
  }
  for(const c of spec.chimneys.filter(c=>region.cells.some(([x,y])=>x===c.x&&y===c.y))){
   const st=stack(2*c.x+1,-2*c.y-1,c.side,level,c.fires,loft&&level===floors)
   const entries=Object.keys(result.surfaces).filter(k=>surfaces[prefix+k]).map(k=>[k,surfaces[prefix+k]])
   const hole=pierce(st,entries)
   stacks.push({...c,...masonry(st,hole,surfaces,(group,name,...p)=>put(group,name,...p.slice(0,3),p[3]||0,[name.replace(/^Chimney[0-9]+_/,'Chimney'),c.x,c.y,c.side].join('/')),'Chimney'+(stacks.length+1)+'_',i=>'Floor'+i,H)})
  }
  for(const fold of result.folds)folds.push({...fold,start:map(fold.start),end:map(fold.end)})
  for(const [j,view] of result.views.entries())views.push({...view,level,edge:signature(lights[j]),name:prefix+view.name,eye:map(view.eye),target:map(view.target),
   hinges:view.hinges.map(h=>({...h,pivot:map(h.pivot),leaf:prefix+h.leaf}))})
 }
 for(const t of spec.towers)turretRooms.push(turret(t,turretRooms.length+1,surfaces,put,loft&&t.f===floors-1,recipe))
 const objects=require('./finish.cjs').finish(recipe,plan,surfaces,ids,wall)
 if(stone){
  // The campus and the standalone preview use identical metric materials.
  const {metric}=require('./campus-uv.cjs')
  for(const [,key] of plan)if(!surfaces[key])surfaces[key]=require('../models/local-meshes.json')[key]
  for(const [key,m] of Object.entries(surfaces))if(!key.includes('@uv')&&!pool?.[key])
   surfaces[key]=metric({...m,uvs:m.uvs.slice()},key.includes('Canopy'))
  spec.stats={triangles:plan.reduce((a,[,key])=>a+surfaces[key].faces.length,0),staircases:stone.landing?last:spec.flights.length*last}
 }
 const shutterStops=require("./clearance.cjs").shutters(plan,surfaces,objects)
 views.sort((a,b)=>b.level-a.level)
 return require('./bend.cjs').bend({...spec,shutterStops,plan,surfaces,folds,views,stacks,turretRooms,components:objects})
}
module.exports={compile,solve,prepare,regions,trace,heights,fixedHeight,dirs,id,kinds,has,mask,run,onFloor,heightAt,canLight}
