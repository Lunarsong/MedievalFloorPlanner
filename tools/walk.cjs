// Lightweight preview navigation. X and Y follow the plan, h is height above
// ground floor. Use a conservative body radius and a ramp over each flight.
const {dirs,has}=require('./plan.cjs')
function approach({at:[x,y]}){
 return {x,y:7-y,h:0,yaw:0,pitch:.291}
}
function walkMasonry(doc){
 const {navigation}=require('./campus-walk.cjs')
 const source=doc.gateApron?{...doc,decks:[...doc.decks,{...doc.gateApron,floor:0}]}:doc
 const closed=navigation(source)
 let opened
 function passage(open){
  if(!open)return closed
  if(!opened){
   opened=!doc.components.some(c=>c.hinge)?closed:navigation({...source,plan:doc.plan.map((part,i)=>{
    const hinge=doc.components[i].hinge
    return hinge?[...part.slice(0,5),hinge.closed+hinge.swing]:part
   })})
  }
  return opened
 }
 function spawn(label='entry'){
  if(label.startsWith('porch:')){
   const d=doc.doors[+label.slice(6)]
   if(d?.style==='college'){
    const [u,v]=dirs[d.side]
    return {x:d.center[0]+u*1.34,y:-d.center[1]+v*1.34,h:0,yaw:Math.atan2(u,v),pitch:.099}
   }
  }
  if(label==='gatewalk'&&doc.gateApron?.beacon)return {...approach(doc.gateApron),x:doc.gateApron.at[0]-doc.gateApron.beacon,pitch:.22}
  if(label==='approach'&&doc.gateApron)return approach(doc.gateApron)
  const f=Number(label.split(':')[1])||0
  const s=doc.wells[0],core=doc.levels[0].core
  const room=core.lookouts?.[f],floor=Number(label.split(':')[2]??s.levels-1)
  if(label.startsWith('lookout:')&&room&&Number.isInteger(floor)&&floor>=room.start&&floor<s.levels){
   const {center:[x,y],dx,dy}=core.lookouts[f]
   // Look back through the doorway, ready to walk into the tower.
   return {x:core.at[0]+x,y:-core.at[1]-y,h:5*floor,yaw:Math.atan2(dx,-dy),pitch:.06}
  }
  if(label==='gallery'&&core.gallery){
   const {dx,dy,depth}=core.gallery,d=core.R+depth*.57
   return {x:core.at[0]+dx*d,y:-core.at[1]-dy*d,h:5*(s.levels-1),yaw:Math.atan2(dx,-dy),pitch:.07}
  }
  if(label==='vault'){
   const h=5*(s.levels-1)
   for(const a of [-.68,.68,-1.86,1.86])for(const b of [-3.54,3.54,-2.64,2.64]){
    const [x,y]=[core.at[0]+a,core.at[1]+b]
    if(closed.can(x,y,s.levels-1))return {x,y:-y,h,yaw:Math.atan2(a,-b),pitch:.749}
   }
  }
  if(label.startsWith('turret:')&&s.turret){
   const u=f===s.levels-1?(s.x1+s.x2)*.5:(s.x0+s.x1)*.5
   const [x,y]=require('./campus-stair.cjs').world(s,u,s.y0-.83)
   return {x,y:-y,h:f*5,yaw:Math.atan2(-s.turret.dx,s.turret.dy),pitch:f===s.levels-1?-.36:.23}
  }
  return {x:doc.origin[0],y:-doc.origin[1],h:f*5,yaw:doc.wells[0].sign*Math.PI/2,pitch:.08}
 }
 function advance(p,dx,dy,open){
  const nav=passage(open)
  const q={x:p.x,y:-p.y,z:p.h,f:Math.round(p.h/5)}
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.063))
  for(let i=0;i<n;i++){
   nav.move(q,q.x+dx/n,q.y)
   nav.move(q,q.x,q.y-dy/n)
  }
  return {...p,x:q.x,y:-q.y,h:q.z}
 }
 return {spawn,advance}
}
function walk(doc){
 if(doc.wells?.length)return walkMasonry(doc)
 doc=doc.navigation||doc
 const {flights,last,levels,recipe,wall,doors,turretRooms,stacks}=doc
 const H=recipe.storeyHeight||3
 const {turns,compact,elevation}=require('./campus-stair.cjs')
 const porches=doc.plan.filter((row,i)=>doc.components?.[i].fields.includes('porch')&&require('./components.cjs').settings(recipe,doc.components[i].id).porch==='gable')
  .flatMap(([,name,x,y,,rot])=>{
   const c=Math.cos(rot*Math.PI/180),s=Math.sin(rot*Math.PI/180)
   const wide=name.startsWith('RoundFrame'),d=wide?1.42:1.253
   return (wide?[.68,3.32]:[.193,1.807]).map(u=>[x+c*u+d*s,-y-s*u+d*c])
  })
 // The grid wall stops at its face. Share the actual stone slices
 // for porches and flying buttresses out beyond that boundary.
 const {clearance,projects}=require('./campus-walk.cjs')
 const apron=recipe.stone&&['hall','gate'].includes(recipe.type)&&clearance(doc.plan.filter(([,key])=>projects(key)),doc.surfaces)
 const radius=.235,roofs=new Map()
 // Locate obstacles from the same placements in the standalone and site walk.
 const furniture=doc.plan.filter((_,i)=>['Banquet','Dais','Assembly'].includes(doc.components?.[i]?.kind))
  .map(([,key,x,y])=>({x,y:-y,dais:key.startsWith('Dais'),chairs:key.startsWith('Assembly')}))
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
 const key=(x,y)=>Math.floor(x)+':'+Math.floor(y)
 for(const [name,m] of Object.entries(doc.surfaces)){
  if(!/Canopy|Dormer\d+$/.test(name))continue
  for(const [i,t] of m.faces.entries()){
   if(!['Slates','BlueTile','ClayTile','RoyalSlate'].includes(m.materials[i]))continue
   const pts=t.map(j=>m.verts[j]),xs=pts.map(p=>p[0]),ys=pts.map(p=>-p[1])
   const [a,b,c]=xs,[d,e,f]=ys,det=(b-a)*(f-d)-(c-a)*(e-d)
   const ceiling=(x,y)=>{
    const u=((x-a)*(f-d)-(c-a)*(y-d))/det,v=((b-a)*(y-d)-(e-d)*(x-a))/det
    return u>=-1e-6&&v>=-1e-6&&u+v<=1.000001?pts[0][2]*(1-u-v)+pts[1][2]*u+pts[2][2]*v-.158:Infinity
   }
   for(let i=Math.floor(Math.min(...xs));i<=Math.max(...xs);i++)for(let j=Math.floor(Math.min(...ys));j<=Math.max(...ys);j++){
    const k=key(i,j)
    if(!roofs.has(k))roofs.set(k,[])
    roofs.get(k).push(ceiling)
   }
  }
 }
 function ground(x,y,h){
  const level=clamp(Math.round(h/H),0,last)
  for(const stairs of flights){
   const [u,v]=dirs[stairs.s],rx=x-stairs.x*2-1,ry=y-stairs.y*2-1
   const t=rx*u+ry*v+1,e=Math.abs(rx*v-ry*u)
   if(turns(H)){
    const a=1-rx*v+ry*u
    if(e<1.15&&t>=0&&t<4.17)return elevation(compact,a,t,h,H,last+1)
    if(e<1.15&&t<0&&t>-.20&&(e<.30||e>.57||(a<1?level===last:!level)))return null
    continue
   }
   if(t>0&&t<4&&e<1){
    const from=Math.round((h-t*H/4)/H),z=from*H+t*H/4
    return e<.47&&from>=0&&from<last&&Math.abs(h-z)<.24?z:null
   }
   if(e<1.25&&e>.47&&t>-.2&&t<4.18)return null
   if(e<1.18&&t<=0&&t>-.28&&level===last)return null
  }
  const rows=levels[Math.min(level,recipe.floors-1)].rows
  if(has(rows,Math.floor(x/2),Math.floor(y/2)))return level*H
  for(const room of turretRooms)if(room.floor===level){
   const [tx,ty]=room.axis,dx=x-room.origin[0],dy=-y-room.origin[1]
   const r=dx*tx+dy*ty,s=dy*tx-dx*ty
   if((Math.abs(r)<.42&&s>=-1.3&&s<=0)||(s<-.88&&s> -2.06&&Math.abs(r)<.62))return level*H
  }
  if(level>0){
   const deck=levels[Math.min(level,recipe.floors-1)]
   for(const e of deck.edges)if(e.offset){
    const [u,v]=dirs[e.side],a=x-2*e.x-1,b=y-2*e.y-1,d=a*u+b*v-1,t=Math.abs(a*v-b*u)
    if(d>=0&&d<=e.offset-.28&&t<=1)return level*H
   }
   return null
  }
  if(recipe.stone||recipe.ports?.length)return 0
  for(const a of doors){
   const [u,v]=dirs[a.side],dx=x-a.center[0],dy=y+a.center[1]
   if(dx*u+dy*v>=0&&Math.abs(dx*v-dy*u)<.83)return -.30*clamp((dx*u+dy*v-.1)/.92,0,1)
  }
  return -.30
 }
 function valid(x,y,z,open=true){
  if(z===null)return false
  if(x< -4||y< -4||x>2*recipe.rows[0].length+4||y>2*recipe.rows.length+4){
   const q=doc.gateApron
   if(!q||z!==0||Math.abs(x-q.at[0])>q.half[0]||Math.abs(y+q.at[1])>q.half[1])return false
  }
  if(apron&&z<2&&!apron(x,-y))return false
  if(z<2)for(const seat of furniture){
   const a=Math.abs(x-seat.x),b=Math.abs(y-seat.y)
   if(seat.chairs){
    if(require('./hall-work.cjs').obstructed(a,b,radius))return false
    continue
   }
   if(seat.dais?Math.hypot(a,b)<1.21+radius:b<2.18+radius&&
    (Math.abs(a-4.18)<.815+radius||Math.abs(a-5.53)<.22+radius||Math.abs(a-2.86)<.22+radius))return false
  }
  if(z<2.45&&porches.some(([a,b])=>Math.max(Math.abs(a-x),Math.abs(b-y))<.28+radius))return false
  for(const b of recipe.bridges){
   if(z>=H*b.floor-1.9||b.style==='plain')continue
   const dx=x-2*b.at[0],dy=y-2*b.at[1]
   const [s,t]=b.axis==='X'?[dx,dy]:[dy,dx]
   if(t>-.45&&t<2*b.width+.45&&Math.abs(t-2*Math.round(t/2))<.46&&Math.min(Math.abs(s),Math.abs(s-2*b.length))<.56)return false
  }
  for(const e of wall){
   if(z>=(e.f+1)*H-.07||z+1.75<=e.f*H)continue
   const [u,v]=dirs[e.side],a=x-2*e.x-1,b=y-2*e.y-1
   const d=a*u+b*v-1-(e.offset||0),t=Math.abs(a*v-b*u)
   if(t>1+radius+((a*v-b*u)<0?e.startReturn||0:e.endReturn||0))continue
   if(e.joint){
    if((open||e.portal||e.archway)&&Math.abs((x-e.joint[0])*v-(y+e.joint[1])*u)<(e.clearRadius?e.clearRadius-radius:.38))continue
   }else if((e.kind==='door'&&(!e.outer||open||e.portal||e.archway)||e.kind==='turret')&&t<.413)continue
   if(d>=-.34&&d<(e.kind==='oriel'?1.1:.34))return false
  }
  for(const st of stacks){
   const [u,v]=dirs[st.side],a=x-2*st.x-1,b=y-2*st.y-1
   const d=a*u+b*v-.52,t=Math.abs(a*v-b*u)
   const active=st.fires.includes(Math.round(z/H))
   if(z<st.top+.56&&d>.0-(active?1.22:.54)&&d<.54&&t<(active?1.07:(.36*st.fires.length+.27)/2+radius))return false
  }
  for(const fn of roofs.get(key(x,y))||[]){
   const under=fn(x,y)
   if(under>z-.12&&under<z+1.79)return false
  }
  return true
 }
 function advance(p,dx,dy,open=true){
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.063))
  let {x,y,h}=p
  for(let i=0;i<n;i++)for(const [a,b] of [[dx/n,0],[0,dy/n]]){
   if(!a&&!b)continue
   const z=ground(x+a,y+b,h)
   if(z!==null&&Math.abs(z-h)<.24&&valid(x+a,y+b,z,open)){x+=a;y+=b;h=z}
  }
  return {...p,x,y,h}
 }
 function spawn(label='entry'){
  if(label==='gatewalk'&&doc.gateApron?.beacon)return {...approach(doc.gateApron),x:doc.gateApron.at[0]-doc.gateApron.beacon,pitch:.22}
  if(label==='approach'&&doc.gateApron)return approach(doc.gateApron)
  const a=doors[0],[u,v]=dirs[a.side]
  const p={x:a.center[0]+u*2.12,y:-a.center[1]+v*2.12,h:-.30,yaw:Math.atan2(u,v),pitch:0}
  if(recipe.stone||recipe.ports?.length)p.h=0
  if(label==='entry'){
   if(recipe.type==='hall'&&doc.plan.some(([,key])=>key.startsWith('Vault@hall')))p.pitch=.253
   return p
  }
  if(label==='vault'){
   const bays=doc.plan.filter(([,key])=>key.startsWith('Vault@hall'))
   if(bays.length){
    const [,,x,y]=bays[0]
    for(const delta of [-.7,.7,-1.35,1.35])if(valid(x+delta,-y,0))return {x:x+delta,y:-y,h:0,yaw:0,pitch:.71}
   }
  }
  if(/^deck:/.test(label)){
   const f=+label.slice(5),h=f*H,cells=levels[Math.min(f,levels.length-1)].cells
   const cx=doc.origin?.[0]??p.x,cy=-(doc.origin?.[1]??-p.y)
   const dist=([a,b])=>Math.hypot(a*2+1-cx,b*2+1-cy)
   for(const [a,b] of cells.slice().sort((a,b)=>dist(a)-dist(b))){
    const x=a*2+1,y=b*2+1
    if(valid(x,y,h)&&ground(x,y,h)===h)return {x,y,h,yaw:0,pitch:.1}
   }
   return p
  }
  const span=/^(under|over):(\d+)$/.exec(label)
  if(span){
   const b=recipe.bridges[+span[2]]
   if(!b)throw Error('Choose a bridge in this house.')
   const over=span[1]==='over',east=b.axis==='X'
   const s=over?.72:b.length,t=over?1:2*b.width-.48
   return {x:2*b.at[0]+(east?s:t),y:2*b.at[1]+(east?t:s),h:over?H*b.floor:-.30,
    yaw:over?(east?-Math.PI/2:Math.PI):(east?0:Math.PI/2),pitch:over?-.04:.09}
  }
  if(label==='room'){
   // Find an oblique view across a clear floor. Prefer the widest view
   // of the hearth, then fall back to looking back towards the entrance.
   const fire=stacks.flatMap(s=>s.fire)[0]
   const [x,y]=fire?.target||a.center
   const [u,v]=fire?dirs[stacks[0].side]:dirs[a.side],z=fire?H*fire.floor:0
   for(const distance of [6,5,4,3,2,1.5,1])for(const offset of [.31,-.31,0]){
    const dx=-u-v*offset,dy=-v+u*offset
    let clear=true
    for(let q=distance;q>=.7;q-=.18){
     if(!valid(x+dx*q,-y+dy*q,z)||ground(x+dx*q,-y+dy*q,z)!==z){clear=false;break}
    }
    if(clear)return {x:x+distance*dx,y:-y+distance*dy,h:z,yaw:Math.atan2(dx-v*offset*.5,dy+u*offset*.5),pitch:-.04}
   }
   return fire?spawn('0'):p
  }
  const fire=stacks.flatMap(s=>s.fire)[Number(label)]
  if(!fire)throw Error('Choose a fireplace in this house.')
  const [x,y,h]=fire.target
  const [sx,sy]=fire.eye
  const yaw=Math.atan2(sx-x,y-sy),z=fire.floor*H
  for(const dist of [2.25,1.83,1.46,1.17,.93]){
   const dx=x+Math.sin(yaw)*dist,dy=-y+Math.cos(yaw)*dist
   if(valid(dx,dy,z)&&ground(dx,dy,z)===z)return {x:dx,y:dy,h:z,yaw,pitch:Math.atan2(h-z-1.6,dist)}
  }
  return p
 }
 return {advance,ground,spawn,valid}
}
module.exports={walk}
