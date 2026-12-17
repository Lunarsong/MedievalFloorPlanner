#!/usr/bin/env node
// Tideglass Collegium: the whole campus, from a recipe.
//   node tools/collegium/campus.cjs [recipe.json] [output folder] [--textures]
// Writes a GLB for each building, ground and prop, and campus.json, which says where each stands,
// what stops a walker, which lights burn and which furniture belongs to which use of the hall.
// The plan's origin is the middle of the Rain Court's pool. X east, Y north, Z up. One unit of the plan is UNIT metres:
// the isles and the houses are drawn at one size and built at another, and what people use keeps theirs (Builder.life).
const fs=require('node:fs'),path=require('node:path')
const {Builder,random,lerp,hash,PI,TAU}=require('./core.cjs'),P=require('./parts.cjs'),F=require('./flora.cjs'),V=require('./gardens.cjs'),R=require('./terrain.cjs'),B=require('./buildings.cjs'),W=require('./wings.cjs'),S=require('./furnish.cjs'),H=require('./hall.cjs'),E=require('./ember.cjs'),A=require('./archive.cjs'),X=require('./works.cjs'),Y=require('./palmhouse.cjs'),Z=require('./beasts.cjs'),K=require('./rocks.cjs'),N=require('./wilds.cjs'),G=require('./glb.cjs'),{settle}=require('./settle.cjs')
const {theme:T,materials}=require('./materials.cjs'),{sin,cos,abs,max,min,round,hypot}=Math
const {scans}=K,L=require('./land.cjs'),{isles,upper,SEA,UP}=L
const UNIT=1.5,GROWTH=1.2,HOME=.85 // metres: of the plan, of a tree; and how much of the plan's size a Residence has
const shore=Object.fromEntries(Object.entries(isles).map(([k,v])=>[k,v.shore]))
const inAny=(list,x,y)=>list.some(([x0,y0,x1,y1])=>x>x0&&x<x1&&y>y0&&y<y1)
// What is built or paved on the main isle, so that nothing grows there.
const built=[[-22.6,-49,36.5,-14],[-29.6,-49,-22,-38.6],[-18.5,-20,18.5,20],[-67.5,-18,-18,30.4],[20,-14.5,67.5,25.5],[-21,19,14,47],[42,-48.8,68,-17],[-70,-56,70,-47.5],[14,27,38,36],[31,20,38,36],[-6.5,14,6.5,22]]
// The slabbed walks of the main isle, and the trodden ones that lead on to the bridges.
const routes={main:[
 {w:3.2,p:[[-33.6,-48.5],[-32.4,-43],[-34.2,-36],[-32.6,-29],[-34.6,-23],[-30,-19.6],[-18,-18.5]]},{w:3.4,p:[[37.3,-48],[38,-16.4],[18,-16.4]]},{w:3,p:[[-70.7,7],[-69.6,3],[-69.5,-13],[-62,-19.9],[-34,-19.9]]},{w:3,p:[[70.7,5],[69.6,2],[69,-16.4],[36,-16.4]]},{w:2.6,p:[[-61,-19.9],[-70,-25],[-70.8,-33],[-69.8,-41],[-64,-48]]},{w:2.6,p:[[69,-15],[70.6,-24],[69.4,-32],[70.2,-40],[64,-48]]},{w:2.4,p:[[-69.6,2],[-70,20],[-64,32.4],[-30,33],[-22.6,28.6],[-21.2,20],[-18,17.6]]},{w:2.6,p:[[69.6,2],[70,17],[66.5,27.2],[42,27.1],[30,27.1],[21,23.6],[17,17]]},{w:2.6,p:[[-70.2,-37.6],[-72,-39.2]]},{w:2.6,p:[[69.8,-37.2],[72,-39.2]]},{w:2.6,p:[[69.6,16],[70.6,29],[67,38.4]]},{w:2.6,p:[[69.6,33],[58,42],[44,44.4],[33.4,46.8]]}]}
// The bridges: from the main isle to each of the others.
// `a`, `c`: how far each lies on the land at its two ends. The last two join the houses of one shore.
const bridges=[
 {to:'rowan',p:[-71.6,7.4,0],q:[-100.4,9.7,-2.5],a:5.2,c:2.2},{to:'briar',p:[-71.6,-39.2,0],q:[-92.2,-60.5,-2.5],a:5.2,c:2.2},
 {to:'wren',p:[71.6,5.4,0],q:[100.4,4.9,-2.5],a:2.8,c:2.2},{to:'lark',p:[71.6,-39.2,0],q:[92,-62.5,-2.5],a:5.2,c:2.6},
 {to:'faculty',p:[-20.6,36.6,UP],q:[-44.4,57.4,4],a:.8,c:2},{to:'workshop',p:[66.4,38.8,0],q:[88.2,64.6,-4.5],a:2.6,c:2.4},{to:'beasts',p:[33,47,0],q:[30,85.4,-2],a:3.2,c:2.8},
 // From the isle of the beasts round the ring of the wild ones.
 {to:'swamp',p:[-12,142,-2],q:[-25,157,-4.5],a:2.6,c:2.6},{to:'frost',p:[-98,166,-4.5],q:[-112.4,153,-3],a:2.8,c:2.6},{to:'forest',p:[-66,202,-4.5],q:[-62,219,-3],a:2.6,c:2.6},{to:'meadow',p:[-21,239,-3],q:[4.6,242,-3],a:2.6,c:2.8},{to:'volcano',p:[84,238,-3],q:[92,212,-3],a:2.8,c:2.6},{to:'beasts by the volcano',p:[78,156,-3],q:[64,138,-2],a:2.6,c:2.6},
 {to:'briar by the garden',p:[-128.6,-10.4,-2.5],q:[-122.6,-36.2,-2.5],a:3.6,c:3.4,green:true},{to:'lark by the garden',p:[128.7,-14.6,-2.5],q:[123.2,-37.6,-2.5],a:3.4,c:3.6,green:true}]
// The quay's edge, from where it leaves the straight sea wall: it bends back along the shore to the garden walks.
const quay=[[50,-55],[59.5,-53.2],[66.5,-49.6]]
// The middle of the round garden west of the hall.
const ROUND=[-55,-34.8]
const onRoute=(x,y,k,list)=>list.some(r=>{for(let i=0;i<r.p.length-1;i++){const [a,b]=[r.p[i],r.p[i+1]],X=b[0]-a[0],Y=b[1]-a[1],t=max(0,min(1,((x-a[0])*X+(y-a[1])*Y)/(X*X+Y*Y)));if(hypot(x-a[0]-t*X,y-a[1]-t*Y)<r.w/2+k)return true}return false})

const reachOf=b=>{let r=0;for(const p of b.parts.values())for(let i=0;i<p.pos.length;i+=3)r=max(r,hypot(p.pos[i],p.pos[i+1]));return r}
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
 put('Shores',b=>{for(const k in isles)R.ground(b,shore[k],isles[k].z,{floor:false,open:(x,y)=>atBridge(x,y)||(k==='main'&&y<-54&&abs(x)<4.9)||(k==='gate'&&abs(x)<5.4&&y>-163)||(k==='workshop'&&x>L.dock[0]-6&&abs(y-L.dock[1])<4.4)})},0,0)
 put('Gate court',b=>{pave(b,shore.gate.map(([x,y])=>[x*.86,(y+171)*.86-171]).map(([x,y])=>[x,min(y,-160.2)]),.03);R.pave(b,[[-4.6,-162.5],[4.6,-162.5],[4.6,-160],[-4.6,-160]],.02,{curb:false});P.disc(b,0,-171,.045,5.2,5.6,'Gilt','ffffff');P.star(b,0,-171,.05,5,{hi:'3f9a92',lo:'236a68'});for(const s of [-1,1]){b.at(s*9.2,-171,0,0,g=>R.pier(g,true));F.shrub(b,s*12,-167,0,1,5+s);F.blooms(b,s*11,-176,0,.9,9+s)}},0,0)
 put('Grounds',b=>{
  // The paved heart: court, hall terrace and the quay along the south.
  {const at=B.POOL.top+.3,arc=s=>Array.from({length:33},(_,i)=>{const a=-PI/2+PI*i/32;return [s*at*cos(a),at*sin(a)]}),[x,y0,y1]=[18.5,-19.5,20]
   for(const s of [-1,1]){const p=[[0,y0],[s*x,y0],[s*x,y1],[0,y1],...arc(s).reverse()];R.pave(b,p,.014,{curb:false,step:1.5})}land.floor(box([-x,y0,x,y1]),.014);land.pits.push([0,0,B.POOL.top+.2,-2.6])}pave(b,[[-67.5,-48],...quay.slice().reverse().map(([x,y])=>[-x,y-.2]),...quay.map(([x,y])=>[x,y-.2]),[67.5,-48]],.014);pave(b,box([22,-48,23.6,-19.5]),.022,{curb:false})
  R.pave(b,[[-6.4,-56.2],[6.4,-56.2],[6.4,-54.6],[-6.4,-54.6]],.026,{curb:false,solid:false}) // the foot of the causeway
  const ways=routes.main.map(r=>({w:r.w,p:R.bend(r.p,3)})),courts=[[-18.8,-19.8,18.8,20.3],[-67.8,-55.5,67.8,-47.7],[21.7,-48,23.9,-19.2]]
  routes.main.forEach((r,i)=>{R.walk(b,r.p,r.w,.035,{open:(x,y)=>inAny(courts,x,y)||ways.some((q,j)=>j!==i&&land.line(q,x,y)<0)});land.walk(ways[i].p,r.w+.3)})
  // Balustrade over the sea.
  for(const s of [-1,1])[[5.0,-55],[21.5,-55],...quay].forEach((q,i,l)=>{if(i)P.balustrade(b,[s*l[i-1][0],l[i-1][1],0],[s*q[0],q[1],0],{balls:false,pier:6})})
  // East garden, between the hall's tall lights and the covered walk.
  for(const y of [-40,-29.5,-19.8])for(const [x0,x1] of [[24.8,30.4]]){for(const e of [-3.6,3.4])F.hedge(b,[x0,y+e,.04],[x1,y+e,.04],.5,.55,round(y));for(let i=0;i<4;i++)F.blooms(b,x0+.8+i*1.3,y+(i%2?-2.2:2),.04,.62,i+round(y)+80,['b88cf0','f2a3cf','fff0d8','9db4ff'][i%4])}
 },0,0)
 // What the buildings stand on is level and bare, and holds a walker.
 const footing=(list,z)=>put('Footings '+z,b=>{for(const r of list){R.pave(b,box(r),z+.005,{solid:false});b.solid((r[0]+r[2])/2,(r[1]+r[3])/2,z-1,r[2]-r[0],r[3]-r[1],1);land.floor(box(r),z,.3)}},0,0)
 footing([[-22,-48,22,-19.5],[-29,-47.4,-21.8,-39],[-66.8,-17.4,-18,29.9],[20.6,-14,67,24.9],[42.4,-47.4,67.6,-17.6]],0)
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
 const shopWalks=[{w:3,p:R.bend([[88.2,64.6],[89.4,70],[90.2,76]],3)},{w:2,p:R.bend([[89.4,70],[96,62.6],[110,60],[126,61],[138,68],[141,73]],4)},{w:2,p:R.bend([[89.4,86],[90.5,94],[98,99.6],[114,101.4],[130,99],[140,92]],4)}]
 put('Islet',b=>{const [X,Y]=W0;pave(b,[[X-21.8,Y-12.2],[X+21.6,Y-12.2],[X+21.6,Y+12.2],[X-21.8,Y+12.2]],LOW+.014);pave(b,[[X+21,Y-10],[X+31.2,Y-10],[X+31.2,Y+10],[X+21,Y+10]],LOW+.02);pave(b,[[X-27.4,Y-6],[X-21.2,Y-6],[X-21.2,Y+6],[X-27.4,Y+6]],LOW+.02)
  P.disc(b,X+26,Y,LOW+.035,3.6,3.85,'Gilt','ffffff',56);P.star(b,X+26,Y,LOW+.04,3.2,{hi:'e4b65e',lo:'b98032'})
  shopWalks.forEach((r,i)=>{if(i)land.walk(r.p,r.w,true);else{R.walk(b,r.p,r.w,LOW+.035);land.walk(r.p,3.3)}})
  // The dock on its piles.
  const D=X+41.5,y0=Y-1;b.box(D,y0,LOW-.35,22,8,.3,'Wood','f0cda6');b.solid(D,y0,LOW-1.05,22,8,1.07);for(let i=0;i<7;i++)for(const y of [y0-3.7,y0+3.7]){const x=D-10+i*3.4;b.at(x,y,-17,0,g=>g.lathe([[.24,0],[.22,13.5],[0,13.52]],14,'Wood','a87850'));if(i%2===0)P.lamp(b,x,y,-3.45,.2,{light:i===6})}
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
 put('Ember Wing',E.ember,-45,4,0,0,{light:true});// The great ring's three circles: lit in the hours of lessons, or always (`duel`: 'pairs'), or never ('one').
 if(recipe.duel!=='one')put('Ember circles',E.circles,-45+E.lines.RING[0],4+E.lines.RING[1],0,0,{solid:false,...recipe.duel!=='pairs'&&{set:'assembly'}});put('Ember Wing rooms',E.rooms,-45,4,0,0,{light:true,room:true});put('Archive Wing',A.archive,50,4,0,0,{light:true});put('Archive library',A.library,50,4,0,0,{light:true,room:true})
 // Its books: stacks below the galleries, between the windows, and cases along the walls above.
 {const q=A.lib,at=(x,y)=>[50+q.x+x,4+y],k=2.6/2/UNIT+.06,d=.26/UNIT+.03,far=y=>abs(y-q.door)>1.9
  for(const [s,ys] of [[1,q.bays.slice(3,11)],[-1,[-6.9,-.4,3.1,6.2,9.6,12.6,16.2]]])ys.forEach((y,i)=>{if(s<0&&!far(y))return;const n=(i*2+(s>0?0:1))%3+1;put('Library stack '+n,b=>S.stack(b,n),...at(s*(q.w-k),y+(s>0?1.7:0)),q.G,s>0?180:0)})
  for(const [z,from] of [[q.U,1],[q.V,0]])for(const s of [-1,1])q.bays.forEach((b0,i)=>{const y=b0+1.7;if(y<from||y>18.9)return;const n=(i+(s>0?0:1))%3+1;put('Library case '+n,b=>S.wallcase(b,n),...at(s*(q.w-d),y),z,-s*90)})}
 put('Meridian Wing',B.meridian,0,32.5,UP,0,{light:true});put('Faculty Court',B.faculty,isles.faculty.at[0],isles.faculty.at[1]+3,isles.faculty.z)
 // The skywalk: out of the Meridian's east door, round a corner and into the Archive's tower.
 {const x=50+A.TOWER,y=29.6,w=3.6,L=x+w/2-9.2,E=y-24.55;put('Skywalk A',b=>B.skywalk(b,L,{south:[0,L-w],shut:true,bays:4}),9.2,y);put('Skywalk B',b=>B.skywalk(b,E,{bays:1}),x-w/2+.03,y-.03,-.02,-90)}
 put('Glasshouse',Y.glasshouse,55,-33,0,0,{light:true})
 for(const [k,name,tint,hx,hy,s] of homes){const {at:[X,Y],z}=isles[k];put('Residence '+name,b=>W.residence(b,tint,name.length+X,s),X+hx,Y+hy,z,0,{light:true,unit:UNIT*HOME});put(`Residence ${name} interior`,b=>W.household(b,tint,name.length*7,s),X+hx,Y+hy,z,0,{light:true,room:true,unit:UNIT*HOME})}
 put('Workshop',X.works,...W0,LOW,0,{light:true,room:true})
 // The sundial garden on the west, which the hall looks at.
 // A round of hedges and flowers, quartered by four walks, about a great armillary; a ring walk runs outside the hedge.
 put('Garden Terrace',b=>{const c=ROUND,D=180/PI,at=(r,a)=>[c[0]+r*cos(a),c[1]+r*sin(a)],tints=['b88cf0','f2a3cf','fff0d8','9d8bff']
  land.floor(Array.from({length:48},(_,i)=>at(12.9,TAU*i/48)),0,0,.4);land.floor(Array.from({length:32},(_,i)=>at(5.9,TAU*i/32)),0,.1,.3)
  P.disc(b,...c,.040,11.0,12.9,'Paving','ffffff',72);P.disc(b,...c,.040,0,5.9,'Paving','ffffff',48);P.disc(b,...c,.052,4.3,4.48,'Gilt','ffffff',64);P.star(b,...c,.056,4.1,{hi:'3f9a92',lo:'236a68'})
  for(const a of [0,90,180,270])b.at(...c,0,a,g=>R.walk(g,[[5.8,0],[11.1,0]],2.2,.032))
  for(const [a,l] of [[0,3.0],[180,2.4]])b.at(...c,0,a,g=>R.walk(g,[[12.8,0],[12.8+l,0]],2.4,.028))
  b.at(...c,0,0,g=>{g.lathe([[2.1,0],[2.1,.22],[1.75,.24],[1.75,.5],[1.2,.62],[.72,1.0],[.58,1.9],[.86,2.15],[1.0,2.3],[0,2.36]],28,'Trim',T.trim,{crease:35});P.armillary(g,0,0,4.3,2.1);g.solid(0,0,0,3.6,3.6,5)},1.2)
  for(let q=0;q<4;q++){const a0=q*PI/2+.145,a1=(q+1)*PI/2-.145,n=9
   for(let i=0;i<n;i++)F.hedge(b,[...at(10.5,lerp(a0,a1,i/n)),0],[...at(10.5,lerp(a0,a1,(i+1)/n)),0],.62,.85,q*9+i)
   for(let i=0;i<6;i++)F.hedge(b,[...at(6.45,lerp(a0+.06,a1-.06,i/6)),0],[...at(6.45,lerp(a0+.06,a1-.06,(i+1)/6)),0],.4,.42,q*9+i+50)
   for(const [r,m] of [[7.15,6],[7.95,8],[8.75,9],[9.5,9]])for(let i=0;i<m;i++){const p=at(r+.16*(hash(i,q,r)-.5),lerp(a0+.12,a1-.12,(i+.5)/m));F.blooms(b,...p,0,.62+.16*hash(q,i,r),i+q*7+round(r*9),tints[(q+(r>7.5&&r<9?1:0))%4])}
   // Two benches on the ring walk for each quarter, and a curved one within, that looks at the armillary.
   const m=(a0+a1)/2;for(const e of [-.34,.34])b.at(...at(11.75,m+e),.04,(m+e)*D-90,g=>{g.box(0,.35,.42,2.2,.55,.12,'Trim','fbeccb',{chamfer:.03});for(const x of [-.8,.8])g.box(x,.35,0,.3,.45,.42,'Trim','ecd6ac');g.solid(0,.35,0,2.2,.55,.5)})
   V.seat(b,...c,5.45,m*D-27,m*D+27)
   {const q=at(12.35,m);b.at(...q,.04,0,g=>{g.lathe([[.24,0],[.24,.10],[.15,.20],[.07,.36],[.055,1.5],[.10,1.58],[.10,1.64],[0,1.66]],14,'Iron','2f6f68',{crease:40});P.lamp(g,0,0,1.64,.2,{range:9});g.solid(0,0,0,.35,.35,2)})}
   for(const a of [a0,a1])F.clump(b,...at(10.5,a),1.05,[.55,.55,.55],30,q*3+round(a*9),{size:.4,up:.6,least:-.5})
   for(const e of [-.45,0,.45])b.solid(...at(8.45,m+e),0,4.4,4.0,1,{yaw:(m+e)*D})}
 },0,0,0,0,{light:true})
 for(let i=0;i<8;i++){const a=TAU*(i+.5)/8,x=ROUND[0]+15.2*cos(a),y=ROUND[1]+15.2*sin(a);if(y<-47||onRoute(x,y,1.2,ways0)||x<-72)continue;garden.push([x,y,i%2?'lilac':'pink'])}

 // ---- The isles of the beasts: the lodge with the gardens about it, and round it the wild isles (wilds.cjs), each a
 // country of its own. Walks are trodden; every place keeps its ground clear.
 const WILD=Object.entries(N.wilds).map(([k,w])=>({k,...w,at:isles[k].at,z:isles[k].z,walks:w.walks.map(r=>({...r,p:r.cut?r.p.map(([x,y])=>[x+isles[k].at[0],y+isles[k].at[1]]):R.bend(r.p.map(([x,y])=>[x+isles[k].at[0],y+isles[k].at[1]]),4)}))}))
 const draw={...Z,...N.make,ruin:N.make.ruin}
 for(const w of WILD){const [X,Y]=w.at
  for(const r of w.walks)land.walk(r.p,r.w,true)
  for(const [x,y,r,h] of w.mounds||[])land.mound(X+x,Y+y,r,h,w.z)
  for(const [n,[x,y]] of Object.entries(w.places))if(draw[n]&&!(w.up||[]).includes(n))put('Beasts '+n,b=>draw[n](b),X+x,Y+y,w.k==='frost'&&n!=='frozen'?min(...[[0,0],[-3,0],[3,0],[0,-2],[0,3]].map(([e,f])=>land.height(X+x+e,Y+y+f)))+.06:w.z,0,{light:true})}
 const wild=k=>WILD.find(w=>w.k===k),spot=(k,n)=>{const w=wild(k),[x,y]=w.places[n];return [w.at[0]+x,w.at[1]+y,w.z]},round32=([x,y],r)=>Array.from({length:32},(_,i)=>[x+r*cos(TAU*i/32),y+r*sin(TAU*i/32)])
 {const [x,y,z]=spot('beasts','lodge');footing([[x-10.6,y-5.8,x+8.6,y+5.5]],z)}
 for(const [k,n,r] of [['beasts','lagoon',8.6],['beasts','green',8.6],['meadow','spring',4.6],['volcano','perch',3.2]])land.floor(round32(spot(k,n),r),isles[k].z,.05,.2)
 {const [x,y,z]=spot('meadow','byre');footing([[x-8.9,y-4.2,x+8.9,y+3.2]],z)}
 {const [x,y,z]=spot('meadow','hill');for(const [r] of Z.tiers)land.mound(x,y,r,.65,z,{flat:true})}
 {const [x,y,z]=spot('beasts','warren');for(const [a,c,r,t] of Z.burrows)land.mound(x+a,y+c,r*1.35,r*.95,z,{front:[sin(t*PI/180),-cos(t*PI/180),r*.66]})}
 for(const [k,n,d] of [['meadow','oak',.1],['meadow','ruin',.45]]){const [x,y]=spot(k,n);put('Beasts '+n,b=>draw[n](b),x,y,land.height(x,y)-d,0,{light:true})}
 // The swamp: its water wherever the ground lies lower, the boards over it, and what grows out of it.
 {const {at:[X,Y],z}=wild('swamp'),deep=(x,y)=>land.height(X+x,Y+y)-z<N.BOG
  put('Swamp water',b=>N.bog(b,(x,y)=>L.depth(shore.swamp,X+x,Y+y)>2&&deep(x,y)),X,Y,z,0);put('Swamp boards',N.planks,X,Y,z,0,{light:true});put('Swamp lights',b=>N.bogLife(b,(x,y)=>L.depth(shore.swamp,X+x,Y+y)>3&&land.height(X+x,Y+y)-z<N.BOG-.35),X,Y,z,0,{light:true})}
 // The volcano: what burns, the arch over the stream, and the terrace at the rim.
 {const {at:[X,Y],z}=wild('volcano');put('Volcano fire',b=>N.fire(b,(x,y)=>land.height(X+x,Y+y)-z),X,Y,z,0,{light:true});put('Volcano arch',N.slab,X+N.over[0],Y+N.over[1],z,0,{light:true})
  const [x,y,h]=N.road.at(-1);put('Volcano terrace',N.lookout,X+x-1.2,Y+y+1.5,z+h,0)
  for(const [i,[x,y,r,t]] of [[33,4,2.6,3.4],[36,-9,2,2.2],[-30,24,2.4,3],[8,39,2.8,3.6],[30,24,2.2,2.6],[-12,-31.5,1.8,1.8]].entries())put('Basalt '+(1+i%3),b=>N.columns(b,[2.6,2.1,1.8][i%3],[3.4,2.6,2.0][i%3],i%3+11),X+x,Y+y,land.height(X+x,Y+y)-.1,i*23,{scale:r/[2.6,2.1,1.8][i%3]})}
 for(const [i,k,x,y,a] of [[0,'beasts',-9.4,-12.4,-60],[1,'beasts',21.6,-11,60],[2,'beasts',14.6,16.6,60],[3,'beasts',-9.6,12,-60],[4,'beasts',2.6,11.4,0],[0,'beasts',-31,30.4,-40],[1,'beasts',39.4,20.6,60],[0,'swamp',33,-5.4,-70],[2,'forest',-8.4,-27,-20],[3,'meadow',-36.6,-.6,-70],[1,'volcano',-31,-20,-50],[4,'frost',33,-5.4,60]])put('Beast sign '+i,b=>Z.sign(b,i),isles[k].at[0]+x,isles[k].at[1]+y,isles[k].z+.02,a)
 for(const [k,i,x,y,z,s] of [['beasts',1,-12,-4,4.6,1.1],['beasts',2,-21,-1,5.8,1.4],['beasts',3,-14,6,5.2,.9],['beasts',5,0,9,6.4,1],['beasts',6,14,1,6.8,1.3],['beasts',8,33,-14,5.6,.9],['beasts',9,-2,-19,5.4,.8],['swamp',4,-20,-11,3.4,1.3],['swamp',5,-10,3,4.2,1.1],['swamp',6,6,-14,3.8,1.5],['swamp',7,-14,9,3.0,.8],['swamp',8,22,2,4.6,1.2],['swamp',9,2,22,3.9,1.0],['swamp',10,-28,12,4.4,1.4],['swamp',11,24,18,3.6,.9],['forest',12,-9,3,5.4,.9],['forest',13,-16,-7,6.2,1.1]])put('Air jelly '+(i%3+1),b=>Z.jelly(b,i%3+1),isles[k].at[0]+x,isles[k].at[1]+y,isles[k].z+z,i*47,{scale:s,solid:false})
 {const go=random(977);for(const [k,n,mat,tints] of [['volcano',64,'Rock',['5c4a48','4a3c3e','6e5048']],['frost',34,'Glacier',['ffffff','eef6ff','dcecff']]]){const w=wild(k),[X,Y]=w.at,kinds=[0,1,2,3].map(i=>b=>Z.rock(b,0,0,.12,[1,.8+.1*i,.62+.12*i],i+970,tints[i%3],mat))
   for(let i=0,made=0;i<900&&made<n;i++){const x=X-44+88*go(),y=Y-44+88*go(),s=.45+1.5*go()**2.2;if(L.depth(shore[k],x,y)<1.5||onRoute(x,y,s+.5,w.walks)||atBridge(x,y,4+s)||Object.values(w.places).some(([a,c,r])=>hypot(x-X-a,y-Y-c)<r+s)||k==='volcano'&&(N.along(N.stream.map(p=>[p[0]+N.cone[0]*0,p[1]]),x-X,y-Y).d<3+s||land.height(x,y)-w.z>9)||k==='frost'&&land.height(x,y)-w.z>9)continue
    made++;put((k==='frost'?'Ice ':'Lava ')+'stone '+i%4,kinds[i%4],x,y,land.height(x,y)-.05*s,go()*360,{scale:s})}}}
 const badWild=w=>k=>(x,y)=>(w.k==='frost'&&land.height(x,y)-w.z>6)||Object.values(w.places).some(([a,c,r])=>hypot(x-w.at[0]-a,y-w.at[1]-c)<r+k-.4)||onRoute(x,y,k,w.walks)||atBridge(x,y,4)||(w.k==='volcano'&&hypot(x-w.at[0]-N.cone[0],y-w.at[1]-N.cone[1])<27)||(w.k==='swamp'&&(land.height(x,y)<w.z-.5||N.boards.some(p=>N.along(p,x-w.at[0],y-w.at[1]).d<1.3+k)))
 // ---- What grows. Trees are things of their own; the low planting is drawn by quarters.
 let go=random(recipe.seed||77);const taken=[],pick=l=>l[Math.floor(go()*l.length)]
 for(const [x,y] of garden)taken.push([x,y])
 const grow=(x,y,z,k,big=1)=>{const i=1+Math.floor(go()*3),s=(.82+.45*go())*big,h={cypress:8+i*.7,willow:6.4,leaf:7.8,olive:6.2,rowan:6.2}[k]||6;put(`Tree ${k} ${i}`,b=>{k==='fir'?N.fir(b,i):k==='cypress'?F.cypress(b,i,h):k==='willow'?F.willow(b,i,h):F.tree(b,i+k.length*5,{kind:k,h,wide:k==='olive'?1.15:1});b.solid(0,0,0,.6,.6,3)},x,y,z-.05,round(go()*360),{scale:s,unit:GROWTH})}
 const scatter=(sh,z,n,bad,gap,wide=0)=>{const X=sh.map(p=>p[0]),Y=sh.map(p=>p[1]),out=[];for(let i=0;i<n*40&&out.length<n;i++){const x=lerp(min(...X),max(...X),go()),y=lerp(min(...Y),max(...Y),go());if(!R.inside(sh,x,y)||R.away(sh,x,y)<1.3||bad(x,y)||Object.values(keep).flat().some(q=>hypot(q[0]-x,q[1]-y)<q[2]+wide)||taken.some(t=>hypot(t[0]-x,t[1]-y)<gap))continue;taken.push([x,y]);out.push([x,y])}return out}
 const bends=Object.fromEntries(Object.entries(routes).map(([k,l])=>[k,l.map(r=>({w:r.w,p:R.bend(r.p,3)}))])),up=(x,y)=>land.height(x,y)
 const badMain=k=>(x,y)=>inAny(built,x,y)||onRoute(x,y,k,bends.main)||hypot(x-ROUND[0],y-ROUND[1])<13.8||atBridge(x,y,4)
 const badHome=(k,g)=>{const {at:[X,Y]}=isles[k];return (x,y)=>(abs(x-X-(k==='faculty'?1:3.4*(X<0?1:-1)))<(k==='faculty'?20:18.6)&&y-Y>(k==='faculty'?-15:1)&&y-Y<(k==='faculty'?19:20.6))||onRoute(x,y,g,paths[k])||(k!=='faculty'&&hypot(x-X,y-Y+9.5)<6.2)||atBridge(x,y,4)}
 const badShop=(x,y)=>inAny([[W0[0]-28.5,W0[1]-13.6,W0[0]+33,W0[1]+13.6],[W0[0]+30,W0[1]-6.5,W0[0]+46,W0[1]+5]],x,y)||onRoute(x,y,1.2,shopWalks)||atBridge(x,y,4)
 const low4=['rowan','briar','wren','lark','faculty']
 for(const [x,y] of scatter(shore.main,0,104,badMain(1.6),2.9))grow(x,y,up(x,y),pick(V.plants.main.trees));for(const k of low4)for(const [x,y] of scatter(shore[k],0,26,badHome(k,1.5),3.7,2.2))grow(x,y,up(x,y),pick(V.plants[k].trees));for(const [x,y] of scatter(shore.workshop,0,34,badShop,3.1))grow(x,y,up(x,y),pick(V.plants.workshop.trees))
 for(const [x,y,k] of [[-25.6,33.5,'cypress'],[-25,38,'cypress'],[-17,42,'cypress'],[8,42.5,'cypress']])grow(x,y,up(x,y),k)
 for(const [x,y,k] of garden)grow(x,y,up(x,y),k)
 for(const y of [-40,-29.5,-19.8])grow(27.6,y,.05,y===-29.5?'lilac':'pink')
 // More of them about the rims, where the lawn ends: an isle is seen against its own green.
 const rim=(sh,n,bad,gap,list,wide)=>{for(const [x,y] of scatter(sh,0,n,(x,y)=>R.away(sh,x,y)>7||bad(x,y),gap,wide))grow(x,y,up(x,y),pick(list))}
 rim(shore.main,28,badMain(1.5),2.5,V.plants.main.trees);for(const k of low4)rim(shore[k],6,badHome(k,1.4),3.4,V.plants[k].trees,1)
 const quarter={};const low=(x,y,k)=>(quarter['Planting '+(k||`main ${y<-18?'south':'north'} ${x<0?'west':'east'}`)]??=[]).push([x,y,up(x,y)])
 for(const p of scatter(shore.main,0,480,badMain(.6),1.05))low(...p);for(const k of low4)for(const p of scatter(shore[k],0,128,badHome(k,.6),1.1))low(...p,k);for(const p of scatter(shore.workshop,0,110,badShop,1.1))low(...p,'workshop')
 // Beds before the hall, in stone curbs: a hedge's foot, and balls of flowers that lean over the edge.
 put('Hall beds',b=>{for(const s of [-1,1])for(const [x0,x1] of [[6.2,9.6],[11.1,15.0],[16.5,20.7]]){
  const a=min(s*x0,s*x1),c=max(s*x0,s*x1),y0=-49.22,y1=-48.22,m=(a+c)/2,w=c-a
  for(const [x,y,u,v] of [[m,y0,w,.16],[m,y1,w,.12],[a+.08,(y0+y1)/2,.16,1],[c-.08,(y0+y1)/2,.16,1]])b.box(x,y,0,u,v,.40,'Trim',T.trim,{skip:'b',chamfer:.035})
  b.box(m,(y0+y1)/2,.0,w-.1,y1-y0-.1,.33,'Foliage','3d2a1a',{skip:'b'});b.solid(m,(y0+y1)/2,0,w,1.1,.5)
  const n=max(1,round(w/.68));for(let i=0;i<n;i++){const x=a+(i+.5)*w/n,q=round(x*13);F.blooms(b,x,y0+.42+.08*hash(i,q),.36,.52+.12*hash(q,i),q+200,['b88cf0','c9a4ff','9d8bff','f2a3cf'][(i+(s>0?1:0))%4]);if(i%2)F.blooms(b,x+.2,y1-.3,.5,.62+.14*hash(i,q),q+260,['a98cf5','d9b8ff'][i%4>1?1:0]);F.clump(b,x+.1,y1-.22,.52,[.36,.24,.34],14,q+300,{size:.36,up:.7,least:-.2,tint:'dcecb0'})}
 }},0,0)
 // Borders: in long drifts along the walks, on one side, on both or on none.
 const border=(p,w,bad,k)=>{let run=0,next=.6;for(let i=1;i<p.length;i++){const [a,c]=[p[i-1],p[i]],l=hypot(c[0]-a[0],c[1]-a[1])||1,n=[(a[1]-c[1])/l,(c[0]-a[0])/l];for(;next<run+l;next+=.95+.5*go()){const t=(next-run)/l
  for(const s of [-1,1])for(const e of [.75,1.75]){const d=w/2+e+.35*go(),x=lerp(a[0],c[0],t)+s*n[0]*d,y=lerp(a[1],c[1],t)+s*n[1]*d
   if(L.fbm(x/7.5+s*9,y/7.5,91,2)<(e>1?.54:.46)||bad(x,y)||Object.values(keep).flat().some(q=>hypot(q[0]-x,q[1]-y)<q[2])||taken.some(q=>hypot(q[0]-x,q[1]-y)<.8)||land.height(x,y)<(k?isles[k].z:0)-.6)continue;taken.push([x,y]);low(x,y,k)}}run+=l}}
 for(const r of bends.main)border(r.p,r.w,badMain(.45));for(const k of low4)for(const r of paths[k])border(r.p,r.w,badHome(k,.45),k);
 const flowers={};for(const [k,n] of [['rowan',160],['briar',150],['wren',160],['lark',560],['faculty',140],['workshop',170],['main',230]])flowers[k]=scatter(shore[k],0,n,k==='main'?badMain(.5):k==='workshop'?badShop:badHome(k,.45),k==='lark'?.5:.65)
 // The wild isles, by a dice of their own: what grows on the others does not move when these change.
 {const dice=go;go=random(411)
  for(const w of WILD){const bad=badWild(w),sh=shore[w.k],g=V.plants[w.k];for(const [x,y] of scatter(sh,0,w.trees,bad(w.big?1.2:1.4),w.big?2.7:3.4))grow(x,y,up(x,y),pick(w.kinds||g.trees),w.big);for(const p of scatter(sh,0,w.low,bad(.6),1.1))low(...p,w.k);for(const r of w.walks)if(!w.ash)border(r.p,r.w,bad(.35),w.k);flowers[w.k]=w.flowers?scatter(sh,0,w.flowers,bad(.4),.6):[]}
  go=dice}
 for(const [k,list] of Object.entries(quarter)){const g=V.plants[k.slice(9)]||V.plants.main,mix=g.low.flatMap(([n,c])=>Array(c).fill(n));put(k,b=>list.forEach(([x,y,z],i)=>{const own=hash(x,y)<.3,drift=(s,n)=>Math.floor(max(0,min(.999,(L.fbm(x/5.5,y/5.5,s,2)-.22)/.56))*n),t=mix[own?Math.floor(hash(y,x+1)*mix.length):drift(93,mix.length)],r=.55+.5*hash(y,x);t==='shrub'?F.shrub(b,x,y,z,r,i+7):t==='fern'?F.fern(b,x,y,z,r*1.1,i+3):F.blooms(b,x,y,z,r,i+9,g.tints[own?Math.floor(hash(i,x)*g.tints.length):drift(97,g.tints.length)])}),0,0)}
 for(const [k,list] of Object.entries(flowers)){if(!list.length)continue;const f=V.plants[k].flowers||[0,1,2,3];put('Flowers '+k,b=>list.forEach(([x,y],i)=>{const q=f[Math.floor(hash(Math.round(x/5),Math.round(y/5),3)*f.length*.999)];F.meadow(b,x,y,up(x,y),.55+.3*hash(x,y),hash(i,y)<.8?q:f[i%f.length],i)}),0,0)}
 // The green edge of each isle: bushes that lean out over the cliff, flowers among them, and trails that hang.
 for(const k in isles){if(k==='gate'||k==='volcano'||k==='frost')continue
  const sh=shore[k],g=V.plants[k]||V.plants.main,ccw=R.area(sh)>0?1:-1,list=[];let left=.8
  for(let i=0;i<sh.length;i++){const a=sh[i],c=sh[(i+1)%sh.length],l=hypot(c[0]-a[0],c[1]-a[1]),n=[(c[1]-a[1])/l*ccw,(a[0]-c[0])/l*ccw]
   for(;left<l;left+=.7+1.0*go()){const t=left/l,x0=lerp(a[0],c[0],t),y0=lerp(a[1],c[1],t);let e=-1;while(e<9&&land.height(x0+n[0]*e,y0+n[1]*e)>isles[k].z-.75)e+=.25
    const x=x0+n[0]*(e-.35),y=y0+n[1]*(e-.35)
    if(atBridge(x,y,4.2)||(k==='main'&&y<-50&&abs(x)<53)||(k==='workshop'&&x>L.dock[0]-8&&abs(y-L.dock[1])<6)||L.fbm(x/9,y/9,51,3)<.33)continue;list.push([x,y,n,go()])}left-=l}
  put('Fringe '+k,b=>list.forEach(([x,y,n,e],i)=>{const z=up(x-n[0]*.3,y-n[1]*.3),h=.62+.6*hash(i,x),yaw=Math.atan2(n[1],n[0])*180/PI+90
   if(e<.40)F.clump(b,x+n[0]*.25,y+n[1]*.25,z+h*.18,[h,h,h*.75],20,i+500,{size:h*.95,up:.7,least:-.5,droop:.34,tint:['eef8c4','dcecb0','fff8c8'][i%3]})
   else if(e<.66)F.blooms(b,x,y,z-.05,h*.85,i+700,g.tints[i%g.tints.length])
   else b.at(x+n[0]*.55,y+n[1]*.55,0,yaw,q=>{F.ivy(q,0,-.25,z+.2,1.8+h,1.8+2.2*h,i+900,{n:30});F.clump(q,0,.45,z+.1,[.7,.5,.4],12,i+950,{size:.62,up:.7,least:-.3,droop:.3,tint:'e6f2b8'})})}),0,0)}
 // Woods on the far isles.
 for(const i of [1,2,3,4])make('Far wood '+i,b=>K.wood(b,i))
 for(const [x,y,r] of L.far){
  const spots=(many,least,gap,f)=>{let q=0;const own=[];for(let i=0;i<many*30&&q<many;i++){const a=go()*TAU,d=r*.86*Math.sqrt(go()),X=x+d*cos(a),Y=y+d*sin(a),Z=land.height(X,Y);if(Z<SEA+4||L.fbm(X/17,Y/17,57,3)<least||abs(land.height(X+2,Y)-Z)>2.2||abs(land.height(X,Y+2)-Z)>2.2||own.some(o=>hypot(o[0]-X,o[1]-Y)<gap))continue;own.push([X,Y]);f(X,Y,Z);q++}}
  spots(round(r*.34),.46,6.5,(X,Y,Z)=>places.push({name:'Far wood '+(1+Math.floor(go()*4)),at:[X,Y,Z-.9].map(v=>v*UNIT),yaw:round(go()*360),scale:(.85+.5*go())}))
  spots(round(r*.16),.40,3,(X,Y,Z)=>{const k=pick(['leaf','olive','cypress','cypress','pink','lilac']),m=1+Math.floor(go()*3);if(modules.has(`Tree ${k} ${m}`))places.push({name:`Tree ${k} ${m}`,at:[X,Y,Z-.2].map(v=>v*UNIT),yaw:round(go()*360),scale:(1.25+.6*go())*UNIT/GROWTH})})}
 // The rocks, what grows on their ledges, and a tree on the greater ones of the near sea.
 {const list=K.rocks(land,atBridge,culverts);for(const {where,...p} of list)places.push({...p,at:p.at.map(v=>v*UNIT),scale:p.scale*UNIT})
  const by={};for(const q of K.ledges(land,list,5))(by[q.where==='sea'?`of the sea ${q.at[1]<-95?'south':'north'} ${q.at[0]<0?'west':'east'}`:q.where]??=[]).push(q)
  for(const [k,l] of Object.entries(by))put('Cliff green '+k,b=>K.green(b,l,(V.plants[k]||V.plants.main).tints),0,0)
  for(const [i,[x,y,r,t]] of L.skerries.entries())if(r>=6){const k=pick(['olive','leaf','pink','lilac']),m=1+i%3;if(modules.has(`Tree ${k} ${m}`))places.push({name:`Tree ${k} ${m}`,at:[x,y,SEA+t-.1].map(v=>v*UNIT),yaw:round(go()*360),scale:.62+.2*go()})}}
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
 const w=(n,f,x,y,z=0,a=0,o={})=>put(n,f,W0[0]+x,W0[1]+y,LOW+.035+z,a,{unit:1.2,...o})
 w('Golem platform',S.platform,8.6,0,0,0,{unit:UNIT,scale:1.5});w('Golem',S.golem,8.0,0,.24,90,{unit:UNIT,scale:2.3})
 for(const [n,f,x,y,z,a,o] of X.fitout())w(n,f,x,y,z,a,{...n.startsWith('Golem made')&&{unit:1.35},...o})
 for(const [x,y,s] of [[24,-8.2,1],[25.4,-8.5,1.2],[24.6,-7.2,.8],[40,2.2,1],[41.2,2.6,1.1],[29.2,8.4,1.2]])w('Crate',b=>S.crate(b),x,y,0,x*13,{scale:s});for(const [x,y] of [[36,-3.8],[37,-3.4],[28,8.6]])w('Barrel',S.barrel,x,y);w('Crane',S.crane,45,1.6,0,0,{unit:UNIT})
 for(const [x,y,a] of [[-25.4,-4.6,90],[-25.4,4.6,90],[-3.5,-21,-6],[12,-21.4,4],[0,18.6,180]])w('Stone bench',bench,x,y,0,a,{unit:1})
 for(const [n,b] of modules)if(!b.triangles)modules.delete(n) // boxes alone
 return {modules,places,solids,lights,doors,shore,land:{height:(x,y)=>land.height(x/UNIT,y/UNIT)*UNIT,write:()=>land.write()}}
}
function chimneys(){return [{at:[isles.workshop.at[0]-16,isles.workshop.at[1]+8.6,-4.5+21.2]},{at:[-12,0,0],off:true}].filter(c=>!c.off)}
if(require.main===module){
 const args=process.argv.slice(2).filter(a=>!a.startsWith('--')),root=path.join(__dirname,'../..'),recipe=JSON.parse(fs.readFileSync(args[0]||path.join(root,'examples/collegium/Tideglass.json')))
 const out=args[1]||path.join(root,'output/tideglass'),textures=process.argv.includes('--textures=embed')?true:process.argv.includes('--textures')?'shared':false;fs.mkdirSync(out,{recursive:true})
 // One set of pictures beside the models, for all of them; --textures=embed puts a copy into each, for a file that goes alone.
 if(textures==='shared')fs.cpSync(path.join(root,'textures/collegium'),path.join(out,'textures'),{recursive:true})
 const t=Date.now(),c=build(recipe),file=n=>n.replace(/[^A-Za-z0-9]+/g,'_')+'.glb'
 let all=0,bytes=0;const modules={}
 for(const [n,b] of c.modules){G.write(path.join(out,file(n)),b,n,{textures});const k=c.places.filter(p=>p.name===n).length;all+=b.triangles*k;bytes+=fs.statSync(path.join(out,file(n))).size;modules[n]={file:file(n),triangles:b.triangles,parts:G.pieces(b).map(q=>q.key)};G.forget(b);for(const [m,p] of b.parts)if(p.pos.some(x=>!isFinite(x))||p.nor.some(x=>!isFinite(x))||p.uv.some(x=>!isFinite(x)))throw Error(`Not a number in ${n}, ${m}`)}
 for(const n in scans){fs.copyFileSync(path.join(root,'models/collegium',n+'.glb'),path.join(out,n+'.glb'));modules[n]={file:n+'.glb',parts:[n]}}
 const files=c.land.write();fs.writeFileSync(path.join(out,'Land.r16'),files.heights);fs.writeFileSync(path.join(out,'LandPaths.tzone'),files.mask);fs.writeFileSync(path.join(out,'LandTints.tzone'),files.tints)
 const r=(k,v)=>typeof v==='number'?Math.round(v*1e4)/1e4:v
 fs.writeFileSync(path.join(out,'campus.json'),JSON.stringify({name:recipe.name,axes:'x east, y north, z up, metres; yaw counterclockwise in degrees',unit:UNIT,sea:SEA*UNIT,hall:recipe.hall||'dining',smoke:chimneys(),rooms:[{name:'Great Hall',at:[0,-34,6.35],size:[28.6,26.6,12.5]},{name:'Archive library',at:[60,5.5,9.9],size:[12.2,37.4,14.2]},{name:'Workshop',at:[isles.workshop.at[0]+9.5,isles.workshop.at[1],-4.5+9],size:[22.4,18,18]},{name:'Workshop floors',at:[isles.workshop.at[0]-11.4,isles.workshop.at[1],-4.5+6.4],size:[18.4,22,12.6]}].map(q=>({...q,at:q.at.map(v=>v*UNIT),size:q.size.map(v=>v*UNIT)})),land:{heights:'Land.r16',size:L.SIZE*UNIT,samplesPerMeter:1/L.STEP/UNIT,low:L.LOW*UNIT,span:L.SPAN*UNIT,paths:'LandPaths.tzone',box:L.MASK.map(v=>v*UNIT),tints:'LandTints.tzone',tintBox:L.TINT.map(v=>v*UNIT)},modules,places:c.places,solids:c.solids,doors:c.doors,lights:c.lights,materials},r,1))
 console.log(`${recipe.name}: ${c.modules.size} modules, ${c.places.length} places, ${all} triangles, ${c.solids.length} solids, ${c.lights.length} lights, ${(bytes/1048576).toFixed(1)} MiB, ${Date.now()-t} ms`)
}
module.exports={build,shore,scans,bridges,UNIT}
