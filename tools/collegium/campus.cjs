#!/usr/bin/env node
// Tideglass Collegium: the whole campus, from a recipe.
//   node tools/collegium/campus.cjs [recipe.json] [output folder] [--textures]
// Writes a GLB for each building, ground and prop, and campus.json, which says where each stands,
// what stops a walker, which lights burn and which furniture belongs to which use of the hall.
// The plan's origin is the middle of the Rain Court's pool. X east, Y north, Z up. One unit of the plan is UNIT metres:
// the isles and the houses are drawn at one size and built at another, and what people use keeps theirs (Builder.life).
const fs=require('node:fs'),path=require('node:path')
const {Builder,random,lerp,hash,PI,TAU}=require('./core.cjs'),P=require('./parts.cjs'),F=require('./flora.cjs'),V=require('./gardens.cjs'),R=require('./terrain.cjs'),B=require('./buildings.cjs'),W=require('./wings.cjs'),S=require('./furnish.cjs'),H=require('./hall.cjs'),G=require('./glb.cjs'),{settle}=require('./settle.cjs')
const {theme:T,materials}=require('./materials.cjs'),{sin,cos,abs,max,min,round,hypot}=Math
const L=require('./land.cjs'),{isles,upper,SEA,UP}=L
const UNIT=1.5,GROWTH=1.2,HOME=.85 // metres: of the plan, of a tree; and how much of the plan's size a Residence has
const shore=Object.fromEntries(Object.entries(isles).map(([k,v])=>[k,v.shore]))
const inAny=(list,x,y)=>list.some(([x0,y0,x1,y1])=>x>x0&&x<x1&&y>y0&&y<y1)
// What is built or paved on the main isle, so that nothing grows there.
const built=[[-22.6,-49,36.5,-14],[-29.6,-49,-22,-38.6],[-18.5,-20,18.5,20],[-52,-16,-17,18],[21,-13,50.5,18],[-21,19,14,47],[38,-43,52,-19],[-56,-56,56,-47.5],[14,27,30,36],[23,15,30,36],[-6.5,14,6.5,22]]
// The slabbed walks of the main isle, and the trodden ones that lead on to the bridges.
const routes={main:[
 {w:3.2,p:[[-33.6,-48.5],[-32.4,-43],[-34.2,-36],[-32.6,-29],[-34.6,-23],[-30,-18.8],[-18,-18.5]]},{w:3.4,p:[[37.3,-48],[38,-16.4],[18,-16.4]]},{w:3,p:[[-57.6,5.4],[-54,3],[-54,-18.5],[-34,-18.5]]},{w:3,p:[[57.6,3.8],[54,2],[53.5,-16.4],[36,-16.4]]},{w:2.6,p:[[-54,-18.5],[-57,-25],[-56.6,-33],[-55.8,-40],[-51.5,-48]]},{w:2.6,p:[[54,-16.4],[56.4,-24],[54.4,-32],[55.8,-40],[51.5,-48]]},{w:2.6,p:[[-54,2],[-54.5,14],[-52,18.6],[-18,18.4]]},{w:2.6,p:[[54,2],[53.5,15],[52,21],[18.5,21],[17,17]]},{w:2.6,p:[[-56,-37.6],[-57.8,-39.8]]},{w:2.6,p:[[55.2,-37.2],[57.8,-39.8]]},{w:2.6,p:[[53.3,16],[55,30],[54,38.4]]}]}
// The bridges: from the main isle to each of the others.
// `a`, `c`: how far each lies on the land at its two ends. The last two join the houses of one shore.
const bridges=[
 {to:'rowan',p:[-58.4,5.8,0],q:[-83.4,7.7,-2.5],a:5.2,c:2.2},{to:'briar',p:[-58.4,-40.2,0],q:[-76.2,-58.5,-2.5],a:5.2,c:2.2},
 {to:'wren',p:[58.4,4.0,0],q:[84.4,2.9,-2.5],a:2.8,c:2.2},{to:'lark',p:[58.4,-40.2,0],q:[76.0,-60.5,-2.5],a:5.2,c:2.6},
 {to:'faculty',p:[-20.6,36.6,UP],q:[-34.4,47.4,4],a:.8,c:2},{to:'workshop',p:[53.6,38.8,0],q:[68.3,58.8,-4.5],a:1.8,c:2.2},
 {to:'briar by the garden',p:[-111.6,-12.4,-2.5],q:[-106.6,-34.2,-2.5],a:3.6,c:3.4,green:true},{to:'lark by the garden',p:[112.7,-16.6,-2.5],q:[107.2,-35.6,-2.5],a:3.4,c:3.6,green:true}]
// The quay's edge, from where it leaves the straight sea wall: it bends back along the shore to the garden walks.
const quay=[[38,-55],[47,-53.2],[53,-49.6]]
const onRoute=(x,y,k,list)=>list.some(r=>{for(let i=0;i<r.p.length-1;i++){const [a,b]=[r.p[i],r.p[i+1]],X=b[0]-a[0],Y=b[1]-a[1],t=max(0,min(1,((x-a[0])*X+(y-a[1])*Y)/(X*X+Y*Y)));if(hypot(x-a[0]-t*X,y-a[1]-t*Y)<r.w/2+k)return true}return false})

const reachOf=b=>{let r=0;for(const p of b.parts.values())for(let i=0;i<p.pos.length;i+=3)r=max(r,hypot(p.pos[i],p.pos[i+1]));return r}
// Scanned rocks (CC0; scans.cjs): models of their own that the campus only places.
const scans={CliffA:{wide:8.3,high:4.9},CliffB:{wide:20.2,high:7.2},BoulderA:{wide:2.5,high:.9},BoulderB:{wide:2.5,high:1.5},BoulderC:{wide:1.3,high:1},ShoreRock:{wide:4,high:1.3}}
function rocks(land,atBridge,culverts,places){
 const go=random(4711),put=(name,x,y,z,yaw,scale)=>places.push({name,at:[x,y,z],yaw,scale})
 const shut=(k,x,y)=>atBridge(x,y,5.5)||(k==='main'&&y<-50&&(abs(x)<8.5||culverts.some(c=>abs(x-c[0])<c[1]/2+2.6)))||(k==='gate'&&abs(x)<8.5&&y>-166)||(k==='workshop'&&x>106&&abs(y-64)<6.5)
 // Where the ground has fallen to half way, going out from a place on the shore.
 const face=(x,y,n,top)=>{for(let t=-2;t<14;t+=.4)if(land.height(x+n[0]*t,y+n[1]*t)<(top+SEA)/2)return t;return 3}
 for(const k in isles){
  const s=isles[k],p=s.shore,len=[0];for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length];len.push(len[i]+hypot(c[0]-a[0],c[1]-a[1]))}
  const all=len.at(-1),at=u=>{u=((u%all)+all)%all;let i=len.findIndex(q=>q>u)-1;const a=p[i],c=p[(i+1)%p.length],t=(u-len[i])/(len[i+1]-len[i]),l=hypot(c[0]-a[0],c[1]-a[1]);return {x:lerp(a[0],c[0],t),y:lerp(a[1],c[1],t),n:[(c[1]-a[1])/l,(a[0]-c[0])/l]}}
  const ccw=R.area(p)>0?1:-1,high=s.z-SEA+1.6
  for(const row of [0,1])for(let u=row*5,i=0;u<all;i++){
   const big=go()<(row?.3:.45),m=scans[big?'CliffB':'CliffA'],k1=(row?.62:1)*high*(.92+.3*go())/m.high*(big?.82:1),w=m.wide*k1,q=at(u+w/2);u+=w*(big?.55:.6)
   const n=q.n.map(v=>v*ccw);if(shut(k,q.x,q.y)||shut(k,q.x-n[1]*w*.36,q.y+n[0]*w*.36)||shut(k,q.x+n[1]*w*.36,q.y-n[0]*w*.36))continue
   const t=face(q.x,q.y,n,s.z),out=row?t+1.9+1.3*go():t+(big?.1:.5)*k1-.2,yaw=Math.atan2(n[1],n[0])*180/PI-90+16*(go()-.5)
   put(big?'CliffB':'CliffA',q.x+n[0]*out,q.y+n[1]*out,row?SEA-1.5+(go()-.5)*1.2:s.z-m.high*k1*.93+(go()-.62)*.9,yaw,k1)
  }
  // Blocks that have fallen to the water.
  for(let u=0;u<all;u+=3.6+3.4*go()){const q=at(u),n=q.n.map(v=>v*ccw);if(shut(k,q.x,q.y))continue;const t=face(q.x,q.y,n,s.z)+2+5*go()**1.5,x=q.x+n[0]*t,y=q.y+n[1]*t,name=['BoulderA','BoulderB','BoulderC','ShoreRock','BoulderB'][Math.floor(go()*5)],m=scans[name],size=(1.8+3.6*go()**1.6)/m.wide*(name==='ShoreRock'?1.8:1);put(name,x,y,max(land.height(x,y),SEA-1.3)-.22*m.high*size,go()*360,size)}
 }
 for(const [x,y,r,h] of L.skerries){const n=round(2+r*.55);for(let i=0;i<n;i++){const a=i*2.4+go(),d=r*.62*Math.sqrt(i/n),name=i<2?'BoulderB':['BoulderA','BoulderC','ShoreRock','BoulderB'][Math.floor(go()*4)],m=scans[name],size=(i<2?h*1.05/m.high:(1.6+.45*r*go())/m.wide)*(1+.2*go()),X=x+d*cos(a),Y=y+d*sin(a);put(name,X,Y,max(land.height(X,Y),SEA-1.5)-.3*m.high*size,go()*360,size)}}
 for(const [x,y,r,h] of L.far)for(let i=0;i<7;i++){const a=TAU*(i+go()*.6)/7,d=r*(.72+.2*go()),X=x+d*cos(a),Y=y+d*sin(a),k1=h*(.45+.4*go())/7;put('CliffB',X,Y,land.height(X,Y)-4.6*k1,a*180/PI-90+40*(go()-.5),max(1.2,k1))}
}
function build(recipe){
 const modules=new Map(),places=[],solids=[],lights=[],doors=[],ways=[]
 const make=(name,fn,unit)=>{if(!modules.has(name)){const b=new Builder(unit);fn(b);settle(b);modules.set(name,b)}return modules.get(name)}
 const put=(name,fn,x,y,z=0,yaw=0,o={})=>{
  const b=make(name,fn,o.unit||UNIT),c=cos(yaw*PI/180),s=sin(yaw*PI/180),k=o.scale||1,at=[x*UNIT,y*UNIT,z*UNIT],to=p=>[at[0]+k*(p[0]*c-p[1]*s),at[1]+k*(p[0]*s+p[1]*c),at[2]+k*p[2]]
  // How far a piece of the room's furniture reaches from its middle: both its looks and what stops a walker go by it.
  const reach=o.set?Number((k*reachOf(b)).toFixed(2)):0
  if(b.triangles)places.push({name,at,yaw,scale:k,...o.set&&{set:o.set,reach},...o.zone&&{zone:o.zone}})
  if(o.solid!==false)for(const q of b.colliders)solids.push({at:to(q.at),size:q.size.map(v=>v*k),yaw:q.yaw+yaw,pitch:q.pitch,...o.set&&{set:o.set,reach}})
  for(const d of b.doors){ // each door of this house: its leaves are modules of their own, hung at their hinges
   if(!modules.has(d.name)){settle(d.leaf);modules.set(d.name,d.leaf)}
   const way=to(d.way),key=way.map(v=>v.toFixed(2)).join();let n=ways.indexOf(key);if(n<0)n=ways.push(key)-1
   doors.push({name:d.name,door:n,way,at:to(d.at),yaw:yaw+d.yaw,side:d.side,size:d.size,turn:d.turn,open:d.open})
  }
  if(o.light)for(const q of b.lights)lights.push({...q,at:to(q.at),...o.room&&{room:true}})
 }
 // ---- The grounds. The land itself is the engine's terrain (land.cjs): here is what stands on it.
 const garden=[],ways0=routes.main.map(r=>({w:r.w,p:R.bend(r.p,3)}))
 const land=new L.Land(),culverts=[[-34,5,false],[-24.5,7,true],[-13,7.4,true],[14.5,7.4,true],[27,5,false]]
 for(const r of bridges){const l=hypot(r.q[0]-r.p[0],r.q[1]-r.p[1]),d=[(r.q[0]-r.p[0])/l,(r.q[1]-r.p[1])/l],n=[-d[1]*2,d[0]*2];land.still.push([r.p[0],r.p[1],4.5],[r.q[0],r.q[1],4.5])
  // The ground goes under what lies on the land.
  for(const [e,m,s] of [[r.p,r.a,1],[r.q,r.c,-1]])land.floor([[-.4,-1],[m+.6,-1],[m+.6,1],[-.4,1]].map(([x,y])=>[e[0]+s*d[0]*x+n[0]*y,e[1]+s*d[1]*x+n[1]*y]),e[2],.35,.1)}
 for(const [x,w] of culverts)land.cuts.push([x-w/2-1.2,-74,x+w/2+1.2,-54.9,-13]);land.cuts.push([-5.2,-74,5.2,-56.4,-12.5],[-5.2,-159.6,5.2,-150,-12.5])
 for(const x of [-4.2,-1.4,1.4,4.2])land.beds.push([x,-160,3]) // no grass through the slabs at the causeway's end
 // Within k metres of a bridge's middle line.
 const atBridge=(x,y,k=2.7)=>bridges.some(r=>R.away([r.p,r.q],x,y)<k)
 const pave=(b,p,z,o)=>{R.pave(b,p,z,o);land.floor(p,z)},box=([a,c,d,e])=>[[a,c],[d,c],[d,e],[a,e]]
 // A wall of air along each shore, but for the bridges.
 put('Shores',b=>{for(const k in isles)R.ground(b,shore[k],isles[k].z,{floor:false,open:(x,y)=>atBridge(x,y)||(k==='main'&&y<-54&&abs(x)<4.9)||(k==='gate'&&abs(x)<5.4&&y>-163)||(k==='workshop'&&x>106&&abs(y-64)<4.4)})},0,0)
 put('Gate court',b=>{pave(b,shore.gate.map(([x,y])=>[x*.86,(y+171)*.86-171]).map(([x,y])=>[x,min(y,-160.2)]),.03);R.pave(b,[[-4.6,-162.5],[4.6,-162.5],[4.6,-160],[-4.6,-160]],.02,{curb:false});P.disc(b,0,-171,.045,5.2,5.6,'Gilt','ffffff');P.star(b,0,-171,.05,5,{hi:'3f9a92',lo:'236a68'});for(const s of [-1,1]){b.at(s*9.2,-171,0,0,g=>R.pier(g,true));F.shrub(b,s*12,-167,0,1,5+s);F.blooms(b,s*11,-176,0,.9,9+s)}},0,0)
 put('Grounds',b=>{
  // The paved heart: court, hall terrace and the quay along the south.
  pave(b,box([-18.5,-19.5,18.5,20]),.014);pave(b,[[-54,-48],...quay.slice().reverse().map(([x,y])=>[-x,y-.2]),...quay.map(([x,y])=>[x,y-.2]),[54,-48]],.014);pave(b,box([22,-48,23.6,-19.5]),.022,{curb:false})
  R.pave(b,[[-6.4,-56.2],[6.4,-56.2],[6.4,-54.6],[-6.4,-54.6]],.026,{curb:false,solid:false}) // the foot of the causeway
  const ways=routes.main.map(r=>({w:r.w,p:R.bend(r.p,3)})),courts=[[-18.8,-19.8,18.8,20.3],[-54.3,-55.5,54.3,-47.7],[21.7,-48,23.9,-19.2]]
  routes.main.forEach((r,i)=>{R.walk(b,r.p,r.w,.035,{open:(x,y)=>inAny(courts,x,y)||ways.some((q,j)=>j!==i&&land.line(q,x,y)<0)});land.walk(ways[i].p,r.w+.3)})
  // Balustrade over the sea.
  for(const s of [-1,1])[[5.0,-55],[21.5,-55],...quay].forEach((q,i,l)=>{if(i)P.balustrade(b,[s*l[i-1][0],l[i-1][1],0],[s*q[0],q[1],0],{balls:false,pier:6})})
  // East garden, between the hall's tall lights and the covered walk.
  for(const y of [-40,-29.5,-19.8])for(const [x0,x1] of [[24.8,30.4]]){for(const e of [-3.6,3.4])F.hedge(b,[x0,y+e,.04],[x1,y+e,.04],.5,.55,round(y));for(let i=0;i<4;i++)F.blooms(b,x0+.8+i*1.3,y+(i%2?-2.2:2),.04,.62,i+round(y)+80,['b88cf0','f2a3cf','fff0d8','9db4ff'][i%4])}
 },0,0)
 // What the buildings stand on is level and bare, and holds a walker.
 const footing=(list,z)=>put('Footings '+z,b=>{for(const r of list){R.pave(b,box(r),z+.005,{solid:false});b.solid((r[0]+r[2])/2,(r[1]+r[3])/2,z-1,r[2]-r[0],r[3]-r[1],1);land.floor(box(r),z,.3)}},0,0)
 footing([[-22,-48,22,-19.5],[-29,-47.4,-21.8,-39],[-51.2,-15.6,-17.5,17.6],[21.5,-12.5,50,17.5],[39,-42.4,51.4,-19.6]],0)
 put('Upper ground',b=>{
  const p=upper,gaps={1:[13.5,10],6:[16.6-9.2,4.8]}
  for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length],l=hypot(c[0]-a[0],c[1]-a[1]),yaw=Math.atan2(c[1]-a[1],c[0]-a[0])*180/PI,q=gaps[i]
   b.at(a[0],a[1],0,yaw,g=>{P.wall(g,0,l,-1,UP,[],{});P.plinth(g,[[0,0,0],[l,0,0]],.6,.14,'ecd6ac',false);g.sweep([[0,0,UP-.3],[l,0,UP-.3]],[[0,0],[.14,.04],[.2,.2],[.2,.34],[-.3,.34],[-.3,.2]],'Trim',T.trim)
    for(const [u,v] of q?[[0,q[0]-q[1]/2],[q[0]+q[1]/2,l]]:[[0,l]]){if(v-u<.8)continue;P.balustrade(g,[u+.05,.15,UP+.03],[v-.05,.15,UP+.03],{pier:5.2,step:.42});}
    for(let k=0;k<l/7;k++)if(hash(i,k)>.45&&!(q&&abs(k*7+3-q[0])<8))F.ivy(g,k*7+3,-.1,UP,2.6,1.9,i*31+k,{n:24})})}
  pave(b,p.map(([x,y])=>[x*.99,y>30?y-.25:y+.2]),UP+.025,{curb:false})
  P.stairs(b,0,15.4,0,9.6,UP,4.7,{under:.5});for(const s of [-1,1]){b.box(s*5.15,17.7,-.2,.7,5.2,UP+.35,'Ashlar','f3e2bd',{skip:'b'});b.box(s*5.15,17.7,UP+.15,.9,5.4,.2,'Trim',T.trim);b.at(s*5.15,15.2,0,0,g=>R.pier(g,true));b.solid(s*5.15,17.7,0,.7,5.2,UP+1)}
 },0,0)
 const Q=HOME;for(const r of bridges)put('Bridge to '+r.to,b=>R.bridge(b,r.p,r.q,r.to==='workshop'?4.6:r.green?3.4:4.2,r),0,0)
 // The isles of the houses: a round of slabs before the door, and trodden walks through the garden.
 const homes=[['rowan','Rowan',T.rowan,0,10.5,1],['briar','Briar',T.briar,1,10,1],['wren','Wren',T.wren,0,10.5,-1],['lark','Lark',T.lark,-1,10,-1]],paths={},keep={}
 // The walks that lead on to the bridge between two houses.
 const joins=k=>{const r=bridges.find(q=>q.green&&(k==='briar'||k==='lark'?q.to.startsWith(k):q.to.startsWith(k==='rowan'?'briar':'lark')));if(k==='briar'||k==='lark'){const {at:[X,Y]}=isles[k];return [{w:1.9,p:[[r.q[0],r.q[1]],[r.q[0],Y+21.6]]}]}const {at:[X,Y]}=isles[k];return [{w:1.9,p:[[X,Y-18.6],[r.p[0],r.p[1]]]}]}
 for(const [k,name,tint,hx,hy,s] of homes){
  const {at:[X,Y],z}=isles[k],g=(x,y)=>[X+x,Y+y],end=bridges.find(r=>r.to===k).q,c=g(hx,-9.5)
  put('Garden '+name,b=>{pave(b,Array.from({length:40},(_,i)=>{const a=TAU*i/40;return [c[0]+4.6*cos(a),c[1]+4.6*sin(a)]}),z+.03);pave(b,box([X+hx-1.7,c[1]+4.2,X+hx+1.7,Y+hy-8.7*Q]),z+.026,{curb:false});b.solid(X+hx,Y+hy,z-1,27.6*Q,14.2*Q,1)},0,0)
  put('Garden of '+name,b=>{keep[k]=V.gardens[k](b,hx,s).map(([x,y,r])=>[X+x,Y+y,r])},X,Y,z,0,{light:true})
  for(const [a,c,d,e] of [[-13.5,-6.8,-7.1,6.8],[7.1,-6.8,13.5,6.8],[-13.5,-5,13.5,5],[-3,-8.6,3,9.6],[min(s*13.4,s*20.4),-2.8,max(s*13.4,s*20.4),3.8]])land.floor(box([X+hx+a*Q,Y+hy+c*Q,X+hx+d*Q,Y+hy+e*Q]),z,.3,.2)
  const list=paths[k]=[{w:2.2,p:[[end[0],end[1]],g(s*20,-4.4),g(hx+s*9,-6),[c[0]+s*4,c[1]+1.4]]},...joins(k),{w:1.9,p:[...Array.from({length:25},(_,i)=>{const a=TAU*i/24;return g(hx+10.6*cos(a),-10.2+8.6*sin(a))})]},{w:1.8,p:[[c[0],c[1]-4],g(hx,-19),g(hx+s*5,-22.5)]},{w:1.8,p:[[c[0]-s*4,c[1]],g(hx-s*11,-8),g(hx-s*20,-5),g(hx-s*22,8),g(hx-s*18,18)]},{w:1.8,p:[g(s*20,-4.4),g(hx+s*23.6,3),g(hx+s*23.6,14),g(hx+s*17,20),g(hx+s*8,21.4),g(hx-s*8,21.4),g(hx-s*18,18)]}]
  for(const r of list){r.p=R.bend(r.p,4);land.walk(r.p,r.w,true)}
 }
 {const {at:[X,Y],z}=isles.faculty;put('Garden of the Faculty',b=>{keep.faculty=V.gardens.faculty(b).map(([x,y,r])=>[X+x,Y+y,r])},X,Y,z,0,{light:true})}
 {const {at:[X,Y],z}=isles.faculty,q=bridges.find(r=>r.to==='faculty').q,list=paths.faculty=[{w:2.6,p:[[q[0],q[1]],[X+20,Y-19.6],[X+12,Y-18.6],[X,Y-18.2]]},{w:2,p:[[X,Y-18.2],[X-14,Y-18.4],[X-24.5,Y-12],[X-26,Y+6],[X-20,Y+20],[X,Y+25.4],[X+18,Y+20.6],[X+25.6,Y+4],[X+24.6,Y-10],[X+20,Y-19.6]]}]
  footing([[X-18.4,Y-13.4,X+18.4,Y+17.4]],z);for(const r of list){r.p=R.bend(r.p,5);land.walk(r.p,r.w,true)}}
 const W0=isles.workshop.at,LOW=isles.workshop.z
 put('Islet',b=>{const [X,Y]=W0;pave(b,[[X-14,Y-9],[X+16,Y-9],[X+16,Y+10],[X-14,Y+10]],LOW+.014)
  R.walk(b,[[67.2,57.4],[70.5,61.4],[75,63.4]],3,LOW+.035);land.walk(R.bend([[67.2,57.4],[70.5,61.4],[75,63.4]],3),3.3)
  // The dock on its piles.
  const D=X+26,y0=Y-1;b.box(D,y0,LOW-.35,22,8,.3,'Wood','f0cda6');b.solid(D,y0,LOW-1.05,22,8,1.07);for(let i=0;i<7;i++)for(const y of [y0-3.7,y0+3.7]){const x=D-10+i*3.4;b.at(x,y,-17,0,g=>g.lathe([[.24,0],[.22,13.5],[0,13.52]],14,'Wood','a87850'));if(i%2===0)P.lamp(b,x,y,-3.45,.2,{light:i===6})}
  for(const y of [y0-3.8,y0+3.8])for(const z of [.5,.95])b.box(D+1,y,LOW+z,20,.08,.1,'Wood','ffdcb4');for(const y of [y0-3.9,y0+3.9])b.solid(D+1,y,LOW,22,.3,1.6);b.solid(D+11,y0,LOW,.3,8,1.6)
 },0,0)
 for(const [x,w,wheel] of culverts)put('Culvert '+(wheel?w:'plain '+w),b=>R.culvert(b,w,-.05,wheel,round(x)),x,-56.9,0,0,{light:true})
 put('Causeway',b=>R.causeway(b,104,7.4),0,-56,0,0,{light:false})
 // ---- The buildings.
 put('Great Hall',b=>{H.shell(b);H.roof(b);b.at(0,-H.Y,0,0,g=>{for(const [x,z,w,h] of [[-21.5,9.6,1.0,8.6],[-16,4.5,1.1,3.6],[-10.2,4.5,1.0,3.4],[10.5,4.5,1.0,3.6],[15.9,9.4,1.1,8.2],[21.6,4.5,1.0,3.6]])F.ivy(g,x,-.30,z,w,h,round(x*7)+400,{n:round(9*h)})})},0,-34,0);put('Great Hall interior',b=>{H.inside(b);H.kitchen(b);for(const [y,w] of [[-11.2,2.2],[-6.7,2.6],[-2.2,2.4],[2.3,2.2],[6.8,2.6],[11.2,2]])b.at(-H.NAVE,y,0,90,g=>F.ivy(g,0,-.1,4.95,w,1.5,round(y*3)+90,{n:26}))},0,-34,0,0,{light:true,room:true})
 put('Covered walk A',b=>B.cover(b,8.8),22.3,-48.2,0,0,{light:true});put('Covered walk B',b=>B.cover(b,33.5),35.7,-48.2,.008,90,{light:true})
 put('Rain Court',B.court,0,0,0,0,{light:true})
 for(const s of [-1,1])put('Court arcade',b=>B.arcade(b,12.2,{top:'terrace',depth:3.6,h:4.8,bay:3.05}),s<0?-18.2:6.0,15.3,0,0)
 for(const [x,y] of [[-14.5,-14.5],[14.5,-14.5],[-14.5,12.6],[14.5,12.6]])put('Banner pier',b=>R.pier(b,true),x,y)
 put('Ember Wing',W.ember,-34.5,1,0,0,{light:true});put('Archive Wing',W.archive,35.5,1,0,0,{light:true});put('Archive library',W.library,35.5,1,0,0,{light:true,room:true})
 // Its books: stacks below the galleries, between the windows, and cases along the walls above.
 {const q=W.lib,at=(x,y)=>[35.5+q.x+x,1+y],k=2.6/2/UNIT+.06,d=.26/UNIT+.03
  for(const [s,ys] of [[1,q.bays.slice(2,8)],[-1,[-5.3,-1.15,3.5,7.85,11.175]]])ys.forEach((y,i)=>{const n=(i*2+(s>0?0:1))%3+1;put('Library stack '+n,b=>S.stack(b,n),...at(s*(q.w-k),y),q.G,s>0?180:0)})
  for(const [s,ys] of [[1,q.bays.slice(2)],[-1,[-5.0,-.95,3.35,7.9,9.6,11.3,13.0]]])ys.forEach((y,i)=>{const n=(i+(s>0?0:1))%3+1;put('Library case '+n,b=>S.wallcase(b,n),...at(s*(q.w-d),y>14?14.1:y),q.U,-s*90)})}
 put('Meridian Wing',B.meridian,0,32.5,UP,0,{light:true});put('Faculty Court',B.faculty,isles.faculty.at[0],isles.faculty.at[1]+3,isles.faculty.z)
 // The skywalk: out of the Meridian's east door, round a corner and into the Archive's tower.
 {const x=35.5+W.TOWER,y=29.6,w=3.6,L=x+w/2-9.2,E=y-16.75;put('Skywalk A',b=>B.skywalk(b,L,{south:[0,L-w],shut:true,bays:3}),9.2,y);put('Skywalk B',b=>B.skywalk(b,E,{bays:2}),x-w/2,y,-.02,-90)}
 put('Glasshouse',B.glasshouse,45.2,-31,0,0,{light:true})
 for(const [k,name,tint,hx,hy,s] of homes){const {at:[X,Y],z}=isles[k];put('Residence '+name,b=>W.residence(b,tint,name.length+X,s),X+hx,Y+hy,z,0,{light:true,unit:UNIT*HOME});put(`Residence ${name} interior`,b=>W.household(b,tint,name.length*7,s),X+hx,Y+hy,z,0,{light:true,room:true,unit:UNIT*HOME})}
 put('Workshop',B.workshop,...W0,LOW,0,{light:true,room:true})
 // The sundial garden on the west, which the hall looks at.
 // A round of hedges and flowers, quartered by four walks, about a great armillary; a ring walk runs outside the hedge.
 put('Garden Terrace',b=>{const c=[-45.2,-32.5],D=180/PI,at=(r,a)=>[c[0]+r*cos(a),c[1]+r*sin(a)],tints=['b88cf0','f2a3cf','fff0d8','9d8bff']
  land.floor(Array.from({length:48},(_,i)=>at(10.2,TAU*i/48)),0,0,.4);land.floor(Array.from({length:32},(_,i)=>at(4,TAU*i/32)),0,.1,.3)
  P.disc(b,...c,.040,8.5,10.2,'Paving','ffffff',64);P.disc(b,...c,.040,0,4.0,'Paving','ffffff',40);P.disc(b,...c,.052,3.45,3.62,'Gilt','ffffff',56);P.star(b,...c,.056,3.3,{hi:'3f9a92',lo:'236a68'})
  for(const a of [0,90,180,270])b.at(...c,0,a,g=>R.walk(g,[[3.9,0],[8.6,0]],2.0,.032))
  for(const [a,l] of [[0,2.2],[180,2.0]])b.at(...c,0,a,g=>R.walk(g,[[10.1,0],[10.1+l,0]],2.4,.028))
  b.at(...c,0,0,g=>{g.lathe([[2.1,0],[2.1,.22],[1.75,.24],[1.75,.5],[1.2,.62],[.72,1.0],[.58,1.9],[.86,2.15],[1.0,2.3],[0,2.36]],28,'Trim',T.trim,{crease:35});P.armillary(g,0,0,4.3,2.1);g.solid(0,0,0,3.6,3.6,5)})
  for(let q=0;q<4;q++){const a0=q*PI/2+.17,a1=(q+1)*PI/2-.17,n=7
   for(let i=0;i<n;i++)F.hedge(b,[...at(8.0,lerp(a0,a1,i/n)),0],[...at(8.0,lerp(a0,a1,(i+1)/n)),0],.62,.85,q*9+i)
   for(let i=0;i<4;i++)F.hedge(b,[...at(4.55,lerp(a0+.08,a1-.08,i/4)),0],[...at(4.55,lerp(a0+.08,a1-.08,(i+1)/4)),0],.4,.42,q*9+i+50)
   for(const [r,m] of [[5.3,5],[6.15,6],[7.0,7]])for(let i=0;i<m;i++){const p=at(r+.2*(hash(i,q,r)-.5),lerp(a0+.12,a1-.12,(i+.5)/m));F.blooms(b,...p,0,.62+.16*hash(q,i,r),i+q*7+round(r*9),tints[(q+(r>6&&r<6.5?1:0))%4])}
   const m=(a0+a1)/2,p=at(9.35,m);b.at(...p,.04,m*D-90,g=>{g.box(0,.35,.42,2.2,.55,.12,'Trim','fbeccb',{chamfer:.03});for(const x of [-.8,.8])g.box(x,.35,0,.3,.45,.42,'Trim','ecd6ac');g.solid(0,.35,0,2.2,.55,.5)})
   for(const a of [a0,a1])F.clump(b,...at(8.0,a),1.05,[.55,.55,.55],30,q*3+round(a*9),{size:.4,up:.6,least:-.5})
   b.solid(...at(6.4,m),0,3.0,6.2,1,{yaw:m*D})}
 },0,0)
 for(let i=0;i<8;i++){const a=TAU*(i+.5)/8,x=-45.2+12.1*cos(a),y=-32.5+12.1*sin(a);if(y<-47||onRoute(x,y,1.2,ways0)||x<-58)continue;garden.push([x,y,i%2?'lilac':'pink'])}

 // ---- What grows. Trees are things of their own; the low planting is drawn by quarters.
 const go=random(recipe.seed||77),taken=[],pick=l=>l[Math.floor(go()*l.length)]
 for(const [x,y] of garden)taken.push([x,y])
 const grow=(x,y,z,k)=>{const i=1+Math.floor(go()*3),s=.82+.45*go(),h={cypress:8+i*.7,willow:6.4,leaf:7.8,olive:6.2,rowan:6.2}[k]||6;put(`Tree ${k} ${i}`,b=>{k==='cypress'?F.cypress(b,i,h):k==='willow'?F.willow(b,i,h):F.tree(b,i+k.length*5,{kind:k,h,wide:k==='olive'?1.15:1});b.solid(0,0,0,.6,.6,3)},x,y,z-.05,round(go()*360),{scale:s,unit:GROWTH})}
 const scatter=(sh,z,n,bad,gap,wide=0)=>{const X=sh.map(p=>p[0]),Y=sh.map(p=>p[1]),out=[];for(let i=0;i<n*40&&out.length<n;i++){const x=lerp(min(...X),max(...X),go()),y=lerp(min(...Y),max(...Y),go());if(!R.inside(sh,x,y)||R.away(sh,x,y)<1.3||bad(x,y)||Object.values(keep).flat().some(q=>hypot(q[0]-x,q[1]-y)<q[2]+wide)||taken.some(t=>hypot(t[0]-x,t[1]-y)<gap))continue;taken.push([x,y]);out.push([x,y])}return out}
 const bends=Object.fromEntries(Object.entries(routes).map(([k,l])=>[k,l.map(r=>({w:r.w,p:R.bend(r.p,3)}))])),up=(x,y)=>land.height(x,y)
 const badMain=k=>(x,y)=>inAny(built,x,y)||onRoute(x,y,k,bends.main)||hypot(x+45.2,y+32.5)<10.9||atBridge(x,y,4)
 const badHome=(k,g)=>{const {at:[X,Y]}=isles[k];return (x,y)=>(abs(x-X-(k==='faculty'?1:3.4*(X<0?1:-1)))<(k==='faculty'?20:18.6)&&y-Y>(k==='faculty'?-15:1)&&y-Y<(k==='faculty'?19:20.6))||onRoute(x,y,g,paths[k])||(k!=='faculty'&&hypot(x-X,y-Y+9.5)<6.2)||atBridge(x,y,4)}
 const badShop=(x,y)=>inAny([[W0[0]-15,W0[1]-10,W0[0]+17,W0[1]+11],[W0[0]+14,W0[1]-6,W0[0]+30,W0[1]+4]],x,y)||onRoute(x,y,1.2,[{w:3,p:[[67.2,57.4],[70.5,61.4],[75,63.4]]}])||atBridge(x,y,4)
 const low4=['rowan','briar','wren','lark','faculty']
 for(const [x,y] of scatter(shore.main,0,78,badMain(1.6),2.9))grow(x,y,up(x,y),pick(V.plants.main.trees));for(const k of low4)for(const [x,y] of scatter(shore[k],0,26,badHome(k,1.5),3.7,2.2))grow(x,y,up(x,y),pick(V.plants[k].trees));for(const [x,y] of scatter(shore.workshop,0,15,badShop,2.9))grow(x,y,up(x,y),pick(V.plants.workshop.trees))
 for(const [x,y,k] of [[-24.5,28,'cypress'],[-24.6,33,'cypress'],[-17,42,'cypress'],[8,42.5,'cypress']])grow(x,y,up(x,y),k)
 for(const [x,y,k] of garden)grow(x,y,up(x,y),k)
 for(const y of [-40,-29.5,-19.8])grow(27.6,y,.05,y===-29.5?'lilac':'pink')
 const quarter={};const low=(x,y,k)=>(quarter['Planting '+(k||`main ${y<-18?'south':'north'} ${x<0?'west':'east'}`)]??=[]).push([x,y,up(x,y)])
 for(const p of scatter(shore.main,0,390,badMain(.6),1.05))low(...p);for(const k of low4)for(const p of scatter(shore[k],0,128,badHome(k,.6),1.1))low(...p,k);for(const p of scatter(shore.workshop,0,52,badShop,1.1))low(...p,'workshop')
 // Beds before the hall, in stone curbs: a hedge's foot, and balls of flowers that lean over the edge.
 put('Hall beds',b=>{for(const s of [-1,1])for(const [x0,x1] of [[6.2,9.6],[11.1,15.0],[16.5,20.7]]){
  const a=min(s*x0,s*x1),c=max(s*x0,s*x1),y0=-49.22,y1=-48.22,m=(a+c)/2,w=c-a
  for(const [x,y,u,v] of [[m,y0,w,.16],[m,y1,w,.12],[a+.08,(y0+y1)/2,.16,1],[c-.08,(y0+y1)/2,.16,1]])b.box(x,y,0,u,v,.40,'Trim',T.trim,{skip:'b',chamfer:.035})
  b.box(m,(y0+y1)/2,.0,w-.1,y1-y0-.1,.33,'Foliage','3d2a1a',{skip:'b'});b.solid(m,(y0+y1)/2,0,w,1.1,.5)
  const n=max(1,round(w/.68));for(let i=0;i<n;i++){const x=a+(i+.5)*w/n,q=round(x*13);F.blooms(b,x,y0+.42+.08*hash(i,q),.36,.52+.12*hash(q,i),q+200,['b88cf0','c9a4ff','9d8bff','f2a3cf'][(i+(s>0?1:0))%4]);if(i%2)F.blooms(b,x+.2,y1-.3,.5,.62+.14*hash(i,q),q+260,['a98cf5','d9b8ff'][i%4>1?1:0]);F.clump(b,x+.1,y1-.22,.52,[.36,.24,.34],14,q+300,{size:.36,up:.7,least:-.2,tint:'dcecb0'})}
 }},0,0)
for(let i=0;i<9;i++)low(-50+i*3.4,-14.9)
 const flowers={};for(const [k,n] of [['rowan',160],['briar',150],['wren',160],['lark',560],['faculty',140],['workshop',90],['main',230]])flowers[k]=scatter(shore[k],0,n,k==='main'?badMain(.5):k==='workshop'?badShop:badHome(k,.45),k==='lark'?.5:.65)
 for(const [k,list] of Object.entries(quarter)){const g=V.plants[k.slice(9)]||V.plants.main,mix=g.low.flatMap(([n,c])=>Array(c).fill(n));put(k,b=>list.forEach(([x,y,z],i)=>{const t=mix[Math.floor(hash(x,y)*mix.length)],r=.55+.5*hash(y,x);t==='shrub'?F.shrub(b,x,y,z,r,i+7):t==='fern'?F.fern(b,x,y,z,r*1.1,i+3):F.blooms(b,x,y,z,r,i+9,g.tints[Math.floor(hash(i,x)*g.tints.length)])}),0,0)}
 for(const [k,list] of Object.entries(flowers)){const f=V.plants[k].flowers||[0,1,2,3];put('Flowers '+k,b=>list.forEach(([x,y],i)=>{const q=f[Math.floor(hash(Math.round(x/5),Math.round(y/5),3)*f.length*.999)];F.meadow(b,x,y,up(x,y),.55+.3*hash(x,y),hash(i,y)<.8?q:f[i%f.length],i)}),0,0)}
 // The green edge of each isle: bushes that lean out over the cliff, flowers among them, and trails that hang.
 for(const k in isles){if(k==='gate')continue
  const sh=shore[k],g=V.plants[k]||V.plants.main,ccw=R.area(sh)>0?1:-1,list=[];let left=.8
  for(let i=0;i<sh.length;i++){const a=sh[i],c=sh[(i+1)%sh.length],l=hypot(c[0]-a[0],c[1]-a[1]),n=[(c[1]-a[1])/l*ccw,(a[0]-c[0])/l*ccw]
   for(;left<l;left+=.7+1.0*go()){const t=left/l,x0=lerp(a[0],c[0],t),y0=lerp(a[1],c[1],t);let e=-1;while(e<9&&land.height(x0+n[0]*e,y0+n[1]*e)>isles[k].z-.75)e+=.25
    const x=x0+n[0]*(e-.35),y=y0+n[1]*(e-.35)
    if(atBridge(x,y,4.2)||(k==='main'&&y<-50&&abs(x)<41)||(k==='workshop'&&x>104&&abs(y-64)<6)||L.fbm(x/9,y/9,51,3)<.33)continue;list.push([x,y,n,go()])}left-=l}
  put('Fringe '+k,b=>list.forEach(([x,y,n,e],i)=>{const z=up(x-n[0]*.3,y-n[1]*.3),h=.62+.6*hash(i,x),yaw=Math.atan2(n[1],n[0])*180/PI+90
   if(e<.40)F.clump(b,x+n[0]*.25,y+n[1]*.25,z+h*.18,[h,h,h*.75],20,i+500,{size:h*.95,up:.7,least:-.5,droop:.34,tint:['eef8c4','dcecb0','fff8c8'][i%3]})
   else if(e<.66)F.blooms(b,x,y,z-.05,h*.85,i+700,g.tints[i%g.tints.length])
   else b.at(x+n[0]*.55,y+n[1]*.55,0,yaw,q=>{F.ivy(q,0,-.25,z+.2,1.8+h,1.8+2.2*h,i+900,{n:30});F.clump(q,0,.45,z+.1,[.7,.5,.4],12,i+950,{size:.62,up:.7,least:-.3,droop:.3,tint:'e6f2b8'})})}),0,0)}
 // Woods on the far isles and a tree on the greater rocks.
 for(const [x,y,r] of L.far){const n=round(r*.34);let q=0;for(let i=0;i<n*14&&q<n;i++){const a=go()*TAU,d=r*.66*Math.sqrt(go()),X=x+d*cos(a),Y=y+d*sin(a),Z=land.height(X,Y);if(Z<SEA+4||L.fbm(X/17,Y/17,57,3)<.42||abs(land.height(X+2,Y)-Z)>1.5||abs(land.height(X,Y+2)-Z)>1.5)continue
  const k=pick(['leaf','leaf','olive','olive','cypress','cypress','pink','lilac']),m=1+Math.floor(go()*3);if(modules.has(`Tree ${k} ${m}`))places.push({name:`Tree ${k} ${m}`,at:[X,Y,Z-.2].map(v=>v*UNIT),yaw:round(go()*360),scale:(1.25+.6*go())*UNIT/GROWTH});q++}}
 {const list=[];rocks(land,atBridge,culverts,list);for(const p of list)places.push({...p,at:p.at.map(v=>v*UNIT),scale:p.scale*UNIT})}
 // Pots with clipped cypress at the hall's front and round the court.
 const topiary=b=>{P.pot(b,0,0,0,1.15);F.cypress(b,5,2.9);b.solid(0,0,0,.9,.9,2)}
 for(const x of [-21.4,-15.75,-10.35,10.35,15.75,21.4])put('Potted cypress',topiary,x,-49.3,0,0,{unit:1.35});for(const [x,y] of [[-18,-8],[-18,10.5],[18,-8.5],[18,10.5],[-5.6,-19],[5.6,-19],[-17,-13],[17,-13]])put('Potted cypress',topiary,x,y,0,0,{unit:1.35})
 const bench=b=>{b.box(0,0,.42,2.2,.55,.12,'Trim','fbeccb',{chamfer:.03});for(const x of [-.8,.8])b.box(x,0,0,.3,.45,.42,'Trim','ecd6ac');b.solid(0,0,0,2.2,.55,.5)}
 for(let i=0;i<16;i++){const a=(i+.5)*22.5*PI/180;put('Stone bench',bench,12.3*cos(a),12.3*sin(a),.03,(i+.5)*22.5-90,{unit:1})}
 // ---- The hall, set for one use or the other, and what stays in it.
 const hy=-34,fz=.035
 // Six long rows for the meals and four blocks of chairs between them: near three hundred at table, near 450 in assembly. Metres.
 const m=v=>v/UNIT,life={unit:1}
 for(const x of [-12.2,-8.6,-5,5,8.6,12.2])for(const y of [-13,-5.2,2.6]){put('Hall table',S.table,m(x),hy+m(y),fz,0,{set:'dining',...life});for(const s of [-1,1])for(const e of [-1.85,1.85])put('Hall bench',S.bench,m(x+s*.92),hy+m(y+e),fz,0,{set:'dining',...life})}
 // In the broad aisle under the tall lights: two rows more.
 for(const x of [24.2,28.6])for(const y of [-13,-5.2,2.6]){put('Hall table',S.table,m(x),hy+m(y),fz,0,{set:'dining',...life});for(const s of [-1,1])for(const e of [-1.85,1.85])put('Hall bench',S.bench,m(x+s*.92),hy+m(y+e),fz,0,{set:'dining',...life})}
 const row=b=>{for(let c=0;c<7;c++)b.at((c-3)*.86,.05*(hash(c,3)-.5),0,(hash(c,5)-.5)*6,S.chair);b.solid(0,0,0,5.7,.5,.5)}
 for(let r=0;r<16;r++)for(const x of [-13,-6.6,6.6,13])put('Hall chairs',row,m(x),hy+m(-13.6+r*1.32),fz,0,{set:'assembly',...life})
 for(const [x,y] of [[-13.2,-3.2],[-13.2,9.9]])put('Furniture trolley',S.trolley,x,hy+y,fz,0,{set:'dining'});for(const y of [-3.4,-.4,9.0,11.9])put('Furniture trolley',S.trolley,-13.2,hy+y,fz,0,{set:'assembly'});for(const x of [-20.6,-19.7,-18.8,-17.9,-17.0])put('Chair stack',S.chairstack,x,hy-.4,fz,180,{set:'dining'})
 for(const [x,y,z] of [[-5.6,11.6,1.04],[5.6,11.6,1.04],[-10.3,-12.6,fz],[-10.3,7.4,fz],[9.9,12.4,fz],[10,-12.7,fz],[20.4,-12.6,fz],[20.4,-4.45,fz],[20.4,4.55,fz],[20.4,12.4,fz],[17,12.6,fz]])put('Palm',b=>S.potplant(b,1),x,hy+y,z)
 // ---- The workshop's work.
 const w=(n,f,x,y,z=0,a=0)=>put(n,f,W0[0]+x,W0[1]+y,LOW+.035+z,a)
 w('Golem platform',S.platform,1.5,0);w('Golem',S.golem,1.5,.6,.16,-28);w('Scaffold',S.scaffold,-1.6,2.6,0,30);w('Scaffold',S.scaffold,4.9,3.1,0,-38)
 for(const [x,y,a,i] of [[-9.2,-6.2,180,1],[-6.1,-6.2,180,2],[-3.0,-6.2,180,1],[-7.6,-2.4,0,2],[-7.6,1.0,90,1],[7.8,6.1,0,2]])w('Workbench '+i,b=>S.workbench(b,i),x,y,0,a)
 for(const [x,y,a,i] of [[-9.3,6.6,0,1],[-6.4,6.6,0,2],[-3.5,6.6,0,1]])w('Shelves '+i,b=>S.shelves(b,i),x,y,0,a);w('Crystals',S.crystals,-9.6,6.6,2.8);w('Crystals',S.crystals,-5.2,4.3);w('Crystals',S.crystals,8.4,-6.2);w('Easel',S.easel,-4.8,-3.0,0,-30);w('Easel',S.easel,5.2,-5.6,0,160)
 for(const [x,y,s] of [[9.9,6.2,1],[10.4,-5.9,1.2],[9.2,-6.3,.8]])w('Crate',b=>S.crate(b),x,y,0,x*9);w('Barrel',S.barrel,11,5.3);for(const [x,y] of [[16.5,-3.2],[18,-3.4],[17.2,-2.0],[24,1.6],[25.2,2.2]])w('Crate',b=>S.crate(b),x,y,0,x*13);for(const [x,y] of [[20,-3.2],[21,-2.6]])w('Barrel',S.barrel,x,y);w('Crane',S.crane,23,2.4,0,0)
 for(const [n,b] of modules)if(!b.triangles)modules.delete(n) // boxes alone
 return {modules,places,solids,lights,doors,shore,land:{height:(x,y)=>land.height(x/UNIT,y/UNIT)*UNIT,write:()=>land.write()}}
}
function chimneys(){return [{at:[79.4,69.2,-4.5+15]},{at:[-12,0,0],off:true}].filter(c=>!c.off)}
if(require.main===module){
 const args=process.argv.slice(2).filter(a=>!a.startsWith('--')),root=path.join(__dirname,'../..'),recipe=JSON.parse(fs.readFileSync(args[0]||path.join(root,'examples/collegium/Tideglass.json')))
 const out=args[1]||path.join(root,'output/tideglass'),textures=process.argv.includes('--textures=embed')?true:process.argv.includes('--textures')?'shared':false;fs.mkdirSync(out,{recursive:true})
 // One set of pictures beside the models, for all of them; --textures=embed puts a copy into each, for a file that goes alone.
 if(textures==='shared')fs.cpSync(path.join(root,'textures/collegium'),path.join(out,'textures'),{recursive:true})
 const t=Date.now(),c=build(recipe),file=n=>n.replace(/[^A-Za-z0-9]+/g,'_')+'.glb'
 let all=0,bytes=0;const modules={}
 for(const [n,b] of c.modules){G.write(path.join(out,file(n)),b,n,{textures});const k=c.places.filter(p=>p.name===n).length;all+=b.triangles*k;bytes+=fs.statSync(path.join(out,file(n))).size;modules[n]={file:file(n),triangles:b.triangles,parts:G.names(b)};for(const [m,p] of b.parts)if(p.pos.some(x=>!isFinite(x))||p.nor.some(x=>!isFinite(x))||p.uv.some(x=>!isFinite(x)))throw Error(`Not a number in ${n}, ${m}`)}
 for(const n in scans){fs.copyFileSync(path.join(root,'models/collegium',n+'.glb'),path.join(out,n+'.glb'));modules[n]={file:n+'.glb',parts:[n]}}
 const files=c.land.write();fs.writeFileSync(path.join(out,'Land.r16'),files.heights);fs.writeFileSync(path.join(out,'LandPaths.tzone'),files.mask)
 const r=(k,v)=>typeof v==='number'?Math.round(v*1e4)/1e4:v
 fs.writeFileSync(path.join(out,'campus.json'),JSON.stringify({name:recipe.name,axes:'x east, y north, z up, metres; yaw counterclockwise in degrees',unit:UNIT,sea:SEA*UNIT,hall:recipe.hall||'dining',smoke:chimneys(),rooms:[{name:'Great Hall',at:[0,-34,6.35],size:[28.6,26.6,12.5]},{name:'Archive library',at:[45,2.2,8.1],size:[9.6,28,11.7]},{name:'Workshop',at:[...isles.workshop.at,-4.5+5.6],size:[23,14,11]}].map(q=>({...q,at:q.at.map(v=>v*UNIT),size:q.size.map(v=>v*UNIT)})),land:{heights:'Land.r16',size:L.SIZE*UNIT,samplesPerMeter:1/L.STEP/UNIT,low:L.LOW*UNIT,span:L.SPAN*UNIT,paths:'LandPaths.tzone',box:L.MASK.map(v=>v*UNIT)},modules,places:c.places,solids:c.solids,doors:c.doors,lights:c.lights,materials},r,1))
 console.log(`${recipe.name}: ${c.modules.size} modules, ${c.places.length} places, ${all} triangles, ${c.solids.length} solids, ${c.lights.length} lights, ${(bytes/1048576).toFixed(1)} MiB, ${Date.now()-t} ms`)
}
module.exports={build,shore,scans,bridges,UNIT}
