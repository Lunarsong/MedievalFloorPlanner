// Attach a habitable octagon along a clear wall plane. The back edge is
// shared with the host, so the deck, masonry, collision and roof agree.
const {PI,cos,sin,tan,hypot}=Math
const {supports}=require('./tower-profile.cjs')
const {facets,mapBays,shoulder}=require('./tower-fit.cjs')
const rot=PI/8
const octagon=p=>Array.from({length:8},(_,i)=>{
 const a=2*rot*i+rot
 return [p*sin(a)/cos(rot),-p*cos(a)/cos(rot)]
})
const compass=['South','Southeast','East','Northeast','North','Northwest','West','Southwest']
function fit(r,levels,wall){
 const core=levels[0].core
 if(!core?.N||!supports(r.type)||r.cluster==='none')return
 const {R,N,at,turret,gallery}=core,f=r.floors-1
 const faces=facets(core)
 const inside=([x,y])=>x>=core.i&&x<core.i+R&&y>=core.j&&y<core.j+R
 mapBays(core,wall.filter(e=>e.f>=f-1&&e.outer&&inside([e.x,e.y])),faces,new Set())
 // A wing can cut the far end of a long wall without touching the
 // projected octagon. Its custom panel would replace the whole doorway.
 for(const k of [f-1,f])shoulder(null,core,levels[k],k,faces)
 const outside=levels[0].cells.filter(p=>!inside(p)).map(([x,y])=>[2*x+1-at[0],-2*y-1-at[1]])
 const chosen=core.lookouts=[]
 const blocked=(x,y,n,p)=>{
  const [dx,dy]=n
  // Reserve space to pass between the stair guard and the arch.
  if(!turret){
   const sign=r.facing[0]<0?1:-1
   for(let t=0;t<1.7;t+=.2){
    const u=sign*(x-dx*t),v=sign*(y-dy*t)
    if(u>1.05&&u<4.77&&v>-2.66&&v<4.01)return true
   }
  }
  const near=(a,b)=>hypot(x+p*dx-a,y+p*dy-b)
  if(outside.some(([a,b])=>near(a,b)<1.24*p+1.43))return true
  if(chosen.some(q=>near(...q.center)<(p+q.p)*1.22))return true
  const box=(u,v,w,depth)=>{
   const X=x+p*dx,Y=y+p*dy
   return hypot(Math.max(0,Math.abs(-v*X+u*Y)-w),Math.max(0,R-u*X-v*Y,u*X+v*Y-R-depth))<p*1.19
  }
  if(turret&&box(turret.dx,turret.dy,2.29,9))return true
  if(gallery&&box(gallery.dx,gallery.dy,gallery.half+.23,gallery.depth+.3))return true
  return r.ports.some(mark=>{
   const [side,level]=mark.split('-')
   if(level!=='used'&&+level<f-1)return false
   const a=Number(side)*PI/2
   const wide=r.ports.includes(side+'-0')&&r.ports.includes(side+'-1')
   return box(sin(a),-cos(a),wide?3.35:2.24,10)
  })
 }
 const clear=b=>!b.open.length&&!b.paint.length&&!b.blocked&&b.i!==turret?.face
 const available=faces.filter(b=>clear(b)&&!b.portal&&b.i!==gallery?.face)
 // A two-storey corbel occupies the ground-floor bay. Keep at least
 // one usable entrance unless the designer has placed a door already.
 let reserve=0
 if(f===1&&!wall.some(e=>!e.f&&e.outer&&e.kind==='door'&&e.authored)){
  const ground=facets(core)
  shoulder(null,core,levels[0],0,ground)
  mapBays(core,wall.filter(e=>!e.f&&e.outer&&inside([e.x,e.y])),ground,new Set())
  if(!ground.some(b=>clear(b)&&!available.includes(faces[b.i])))reserve=1
 }
 const targets=r.cluster==='pair'?[.86,.33]:[.86,.15,.54]
 for(const theta of targets){
  if(available.length<=reserve)break
  const rank=chosen.length,p=[2.12,2.03,1.96][rank]
  const target=(r.apex==='west'?1-theta:theta)*N
  const score=i=>Math.abs(sin(PI*(target-i)/N))
  available.sort((a,b)=>score(a.i)-score(b.i)||a.i-b.i)
  for(const b of available){
   const {v:[dx,dy],d,i}=b,x=d*dx,y=d*dy
   if(blocked(x,y,b.v,p))continue
   const center=[x+p*dx,y+p*dy]
   const polygon=octagon(p).map(([a,b])=>[center[0]-dy*a-dx*b,center[1]+dx*a-dy*b])
   chosen.push({face:i,rank,p,angle:i*360/N,center,polygon,dx,dy,side:compass[Math.round(i*8/N)%8]})
   available.splice(available.indexOf(b),1)
   break
  }
 }
 // Work down from the roof. A corbel occupies the wall below its
 // lowest doorway. A grounded turret has a plinth instead.
 const lower=new Map()
 const layer=k=>{
  if(!lower.has(k)){
   const list=facets(core)
   shoulder(null,core,levels[k],k,list)
   mapBays(core,wall.filter(e=>e.f===k&&e.outer&&inside([e.x,e.y])),list,new Set())
   lower.set(k,list)
  }
  return lower.get(k)
 }
 const authored=wall.some(e=>!e.f&&e.outer&&e.kind==='door'&&e.authored)
 for(const q of chosen){
  const count={single:1,double:2,stepped:3-q.rank,full:r.floors}[r.turretLevels]
  q.start=f
  q.target=Math.max(0,r.floors-count)
  while(q.start>q.target){
   const k=q.start-2
   if(k>=0){
    const face=layer(k)[q.face]
    if(!clear(face)||face.portal)break
    if(!k&&!authored&&!layer(0).some(b=>clear(b)&&b.i!==q.face&&
     !chosen.some(other=>other.face===b.i&&other.start<=1)))break
   }
   q.start--
  }
 }
 core.satellites=chosen.map(q=>q.face)
}

const gothic=require('./gothic-work.cjs')
// The pointed underside follows the same octagon as the room. Each
// course moves back towards the blank pier beneath the entrance.
function bracket(g,K,p){
 const {gold,trim,C}=K
 const line=(z,size,back=.065)=>octagon(size).map(([x,y])=>[x,p-size+back+y,z])
 const run=(a,b,col=trim,mat='Stone')=>g.loft(line(...a),line(...b),mat,col)
 run([-2.57,.19],[-2.24,.481])
 run([-2.24,.481],[-2.1,.522],'edcd94')
 run([-2.1,.492],[-1.82,.578])
 run([-1.82,.578],[-1.03,p*.68],C.stone)
 run([-1.03,p*.68],[-.943,p*.728],gold,'Metal')
 run([-.943,p*.728],[-.51,p*1.049,.148])
 run([-.51,p*1.049,.148],[-.37,p*1.069,.148],'ead1ae')
 run([-.37,p*1.069,.148],[-.257,p*1.069,.148],C.edge,'Stone')
 for(const i of [0,1,2,5,6,7]){
  const rib=(a,b,w)=>g.bar(line(...a)[i],line(...b)[i],w,w,'e4c7a1','Stone')
  rib([-1.83,.58],[-1.046,p*.68],.095)
  rib([-.949,p*.731],[-.51,p*1.056,.148],.131)
 }
}
function chamber(g,K,p){
 const {trim,gold,C}=K
 // Engraved compass inset in the flagstones below the lantern.
 const tess=(z,d)=>octagon(d).map(([x,y])=>[x,y,z])
 g.loft(tess(-.31,p),tess(0,p),'Flags','ffeacc')
 const ring=(z,a,b,c,m='Stone')=>g.drum(0,0,z,a/cos(rot),a/cos(rot),b,c,m,8,rot)
 ring(.002,.84,.006,C.edge)
 ring(.008,.794,.005,gold,'Metal')
 ring(.013,.753,.004,C.cloth,'Pigment')
 const ray=i=>{
  const t=i*PI/8,l=i%2?.175:i%4?.48:.732
  return [l*cos(t),l*sin(t),.019]
 }
 for(let j=0;j<16;j++)g.face([[0,0,.02],ray(j),ray(j+1)],'Metal',j%2?gold:'ffe2a3')
 ring(.021,.088,.004,'fff2ce')
 const wall=octagon(p),inside=octagon(p-.34)
 for(const [j,[x,y]] of wall.entries()){
  // The last two external shafts would land in the host doorway.
  if(j!==3&&j!==4)gothic.shaft(g,x,y,0,4.31,.106,K)
  const [u,v]=inside[j]
  if(j!==3&&j!==4){
   gothic.shaft(g,u,v,0,3.21,.068,K)
   g.drum(u,v,3.18,.105,.149,.16,trim,'Stone',8)
  }
 }
 // Each tier has its own ledge. The rear edge stays inside the wall.
 for(const [z,h,w,col,mat] of [[.045,.19,.085,trim],[.237,.039,.092,gold,'Metal'],[.28,.074,.058,'dbbf97']]){
  const section=(d,t)=>octagon(d).map(([x,y])=>[x,y,t])
  for(let i=0;i<8;i++){
   if(i===4)continue
   const j=(i+7)%8,a=section(p+w,z),b=section(p-.391,z)
   const q=[a[j],a[i],b[i],b[j]]
   g.loft(q,q.map(([x,y])=>[x,y,z+h]),mat||'Stone',col)
  }
 }
}
function ceiling(g,K,r,p){
 const {trim,gold,C}=K
 if(r.vault!=='none')require('./rib-vault.cjs').vault(g,K,octagon(p),4.54,r.vault,false,true)
 else{
  g.band(0,0,4.109,p/cos(rot),.156,'c78955','Chestnut',8,rot)
  for(const pt of octagon(p-.281))g.bar([0,0,4.073],[...pt,4.073],.122,.146,'8f5539','Chestnut')
 }
 // A suspended brass armillary, clear of the walker's head.
 g.band(0,0,3.182,.026,1.067,gold,'Metal',8)
 for(const h of [3.142,3.242])g.band(0,0,h,.112,.071,C.edge,'Metal',8)
 for(const [u,v] of [[[1,0,0],[0,0,1]],[[0,1,0],[0,0,1]],[[1,0,0],[0,.954,.3]]])
  g.hoop([0,0,2.842],.349,.018,u,v,gold,'Metal',24)
 g.drum(0,0,3.042,.086,.172,.109,trim,'Stone',8)
 g.drum(0,0,2.537,.029,.123,.086,gold,'Metal',8)
 if(r.stone==='ashlar')g.band(0,0,2.623,.126,.419,'ffd176','Honey',8)
 else g.jewel(0,0,2.843,.273)
}
function build(out,r,q,pitch){
 const {K,put}=out,{p,rank,angle,center,start}=q
 if(start)put(start-1,'Corbel@'+p,...center,5*start,angle,()=>K.shape(g=>bracket(g,K,p)))
 for(let f=start;f<r.floors;f++)storey(out,r,q,f)
 put('Roof','Satellite@'+[rank,p,r.curve,pitch],...center,5*r.floors,angle,()=>K.shape(g=>gothic.lantern(g,K,r,p,rank,pitch)))
}
function storey(out,r,q,f){
 const {K,put,deck,lamps}=out,{p,rank,angle,center,polygon}=q
 const z=5*f,span=2*p*tan(rot),top=f===r.floors-1
 const use=r.turretRooms[rank+':'+f]||'empty'
 deck([0,0],[p,p],f,false,polygon)
 Object.assign(out.decks.at(-1),{lookout:rank,use,side:q.side})
 put(f,'OrielDeck@'+p,...center,z,angle,()=>K.shape(g=>chamber(g,K,p)))
 if(!f)put(0,'TurretFoot@'+p,...center,0,angle,()=>K.shape(g=>{
  // A splayed foot around seven sides leaves the level threshold clear.
  for(let i=0;i<8;i++)if(i!==4){
   const j=(i+7)%8
   const ledge=(z,d)=>{
    const a=octagon(p+d),b=octagon(p-.13)
    return [a[j],a[i],b[i],b[j]].map(t=>[...t,z])
   }
   g.loft(ledge(-.36,.22),ledge(.03,.22),'Stone',K.trim)
   g.loft(ledge(.03,.23),ledge(.177,.108),'Stone',K.C.stone)
  }
 }))
 if(use!=='empty')put(f,'TurretFit@'+[p,use],...center,z,angle,()=>K.shape(g=>require('./turret-rooms.cjs').fit(g,K,p,use)))
 for(let i=0;i<8;i++){
  if(i===4)continue
  const a=(angle+45*i)*PI/180
  const front=i===0,blind=i===3||i===5
  const mode=r.towerWindows==='auto'?(r.type==='drum'?'slit':'lancet'):r.towerWindows
  const radius=mode==='slit'?.234:mode==='great'?.495:.412
  const x=center[0]+sin(a)*p,y=center[1]-cos(a)*p
  const shape=blind?'Ashlar':'Lookout'
  put(f,shape+'@oriel'+[p,mode,front],x,y,z,angle+i*45,()=>K.shape(g=>{
   if(blind)g.wall([[-span/2,0],[span/2,0],[span/2,4.32],[-span/2,4.32]],0,.34)
   else{
    g.lancet(0,0,0,span,4.12,radius,front?.75:.92,1.196,true,false,.34,mode==='great'||front&&mode!=='slit',tan(rot))
    g.wall([[-span/2,4.12],[span/2,4.12],[span/2,4.32],[-span/2,4.32]],0,.34)
   }
  }),i*span)
 }
 // Hide a ceiling together with the room above in cutaway mode.
 const above=top?'Roof':f+1
 put(above,'LookoutCeiling@'+[p,r.vault],...center,z,angle,()=>K.shape(g=>ceiling(g,K,r,p)))
 if(!top)put(above,'TurretString@'+p,...center,z,angle,()=>K.shape(g=>{
  const run=(h,t,a,b,c=K.trim,m='Stone')=>g.drum(0,0,h,(p+a)/cos(rot),(p+b)/cos(rot),t-h,c,m,8,rot)
  run(4.271,4.33,.055,.12)
  run(4.33,4.4,.123,.123,K.gold,'Metal')
  run(4.4,4.594,.095,.17)
  run(4.594,4.69,.18,.18,'e2caa3')
  run(4.69,4.997,.128,.041,K.C.edge)
  for(let i=0;i<8;i++){
   const a=i*PI/4
   for(let j=-1;j<=1;j++){
    const d=p+.127,x=d*sin(a)+.38*j*cos(a),y=-d*cos(a)+.38*j*sin(a)
    g.drum(x,y,4.761,.008,.067,.071,K.gold,'Metal',4,a)
    g.drum(x,y,4.832,.067,.008,.071,K.gold,'Metal',4,a)
   }
  }
 }))
 lamps.push([...center,z+2.827,r.stone==='ashlar'?'warm':'blue',13])
}
module.exports={fit,build}
