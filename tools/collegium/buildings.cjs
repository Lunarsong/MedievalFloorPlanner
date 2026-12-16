// The wings of the Collegium. Each is drawn about its own origin, its ground at 0.
const P=require('./parts.cjs'),F=require('./flora.cjs'),R=require('./terrain.cjs'),S=require('./furnish.cjs'),{theme:T}=require('./materials.cjs')
const {add,sub,mul,unit,lerp,hash,PI,TAU}=require('./core.cjs')
const {sin,cos,abs,max,min,round,hypot,atan2}=Math
const D=180/PI,frame='2c6f62',grounded=b=>{b.shade=(p,n)=>1-.18*Math.exp(-max(0,p[2])/1.1)}
// Rows of windows over a length: [sill, spring, width].
const rows=(l,list,bay,margin=.9)=>{const n=max(1,round((l-2*margin)/bay));return list.flatMap(([a,c,w])=>Array.from({length:n},(_,i)=>P.open(margin+(l-2*margin)*(i+.5)/n,w,a,c)))}
// A wing: a ridge roof over walls that follow a path with square corners. The right hand of the
// path is one side, the left the other.
function wing(b,path,half,h,o={}){
 const {roof=3.4,mat='Barrel',tint=T.ember,list=[[1.2,3.0,1.5]],bay=3.4,closed=false,band,over=.6,pil=true,seen=()=>true,curve=0,glaze={},solid=true,plinth=true,ends=true,skin={}}=o
 const n=path.length,seg=closed?n:n-1,u=i=>unit([...sub([...path[(i+1)%n],0],[...path[i],0])])
 const off=(i,s)=>{const a=i>0||closed?u((i-1+n)%n):null,c=i<n-1||closed?u(i%n):null,ra=a&&[a[1],-a[0]],rc=c&&[c[1],-c[0]],r=ra&&rc?[(ra[0]+rc[0]),(ra[1]+rc[1])]:ra||rc,k=ra&&rc?1/(1+ra[0]*rc[0]+ra[1]*rc[1]):1;return [path[i][0]+r[0]*s*k,path[i][1]+r[1]*s*k]}
 const side=(A,B,name,i)=>{
  const l=hypot(B[0]-A[0],B[1]-A[1]),a=atan2(B[1]-A[1],B[0]-A[0])*D
  b.at(A[0],A[1],0,a,g=>{
   const made=o.openings?.(name,i,l),q=made||rows(l,list,bay),low=q.filter(k=>k.sill<(band||1e9)),high=q.filter(k=>k.sill>=(band||1e9))
   if(band&&!low.some(k=>P.top(k)>band)){P.wall(g,0,l,0,band,low,{t:.4,...skin});P.wall(g,0,l,band,h,high,{t:.4,...skin});P.band(g,[[0,0,band-.1],[l,0,band-.1]],.13,.24,T.trim,'Trim',false)}else P.wall(g,0,l,0,h,q,{t:.4,...skin})
   for(const k of q){if(k.door){P.surround(g,k,{sill:false,w:.34});if(k.door==='hung')P.hung(g,k);else P.door(g,k);for(const s of [-1,1])P.sconce(g,k.x+s*(k.w/2+.75),max(k.sill,0)+2.4)}else if(!k.void)P.window(g,k,{frame,mat:k.mat||'Glow',surround:{w:k.w>2.2?.36:.24,proud:k.w>2.2?.14:.09},...glaze})}
   if(plinth)P.plinth(g,[[0,0,0],[l,0,0]],.8,.14,'ecd6ac',false)
   P.crown(g,[[0,0,h-.5],[l,0,h-.5]],.85,{closed:false,step:.6})
   if(pil)for(const x of [.32,l-.32])P.pilaster(g,x,.8,h-1.3,.6,.16)
   o.dress?.(g,name,i,l)
   // What stops a walker: the wall, but for a door that opens.
   const way=q.find(k=>k.door==='hung');if(solid&&way){const x0=way.x-way.w/2,x1=way.x+way.w/2;g.solid(x0/2,.2,0,x0,.4,h);g.solid((x1+l)/2,.2,0,l-x1,.4,h);g.solid(way.x,.2,P.top(way),way.w,.4,h-P.top(way));if(way.sill>0)g.solid(way.x,.2,0,way.w,.4,way.sill)}else if(solid)g.solid(l/2,.2,0,l,.4,h)
  })
 }
 for(let i=0;i<seg;i++){const j=(i+1)%n;if(seen('r',i))side(off(i,half),off(j,half),'r',i);if(seen('l',i))side(off(j,-half),off(i,-half),'l',i)}
 if(!closed&&ends){side(off(0,-half),off(0,half),'start',0);side(off(n-1,half),off(n-1,-half),'end',0)}
 P.ridge(b,path.map(p=>[...p,h+.12]),half,roof,mat,tint,{over,closed,curve,cap:o.cap||(mat==='Barrel'?'Barrel':'Seam'),capTint:o.capTint||tint})
}
// Glass let into a ridge roof: between two points of its path, on the right or the left.
function skylight(b,p,q,half,h,roof,s,t0=.24,t1=.80,over=.6){
 const d=unit([q[0]-p[0],q[1]-p[1],0]),r=[d[1]*s,-d[0]*s],W=half+over,drop=-over*roof/half,L=hypot(q[0]-p[0],q[1]-p[1]),k=.09,up=unit([roof,W])
 const at=(x,t,e=k)=>[p[0]+d[0]*x+r[0]*W*(1-t),p[1]+d[1]*x+r[1]*W*(1-t),h+.12+lerp(drop,roof,t)+e],n=max(1,round(L/1.5))
 for(let i=0;i<n;i++){const a=L*i/n+.06,c=L*(i+1)/n-.06,f=[at(a,t0),at(c,t0),at(c,t1),at(a,t1)];b.face(s>0?f:f.reverse(),'GlowTeal',i%3?'cfeff0':'ffffff')}
 for(let i=0;i<=n;i++)b.bar(at(L*i/n,t0,k+.03),at(L*i/n,t1,k+.03),.12,.12,'Iron','6f8fa6');for(const t of [t0,(t0+t1)/2,t1])b.bar(at(0,t,k+.03),at(L,t,k+.03),.13,.13,'Iron','6f8fa6')
}
function chimney(b,x,y,z,h,s=1){b.box(x,y,z,1.1*s,.8*s,h,'Ashlar','f3e0ba',{skip:'b'});b.box(x,y,z+h,1.35*s,1.05*s,.22,'Trim',T.trim);for(const k of [-.28,.28])b.at(x+k*s,y,z+h+.2,0,g=>g.lathe([[.15,0],[.12,.45],[.16,.5],[.10,.52]],9,'Paint','c9764a'),s)}
function dormer(b,w,tint,mat){const q=P.open(0,w,.3,1.0);P.wall(b,-w/2-.3,w/2+.3,0,1.95,[q],{t:.2});P.glaze(b,q,{frame,y:.1});P.surround(b,q,{w:.15,proud:.07});P.ridge(b,[[0,-.15,1.9],[0,2.8,1.9]],w/2+.3,.65,mat,tint,{over:.18,cap:mat,capTint:tint});for(const k of [-1,1])b.box(k*(w/2+.25),1.3,-.6,.12,2.6,2.5,'Trim',T.trim)}
// An arcade that looks south. Its back is at +depth. `top` is a roof or a terrace.
function arcade(b,L,o={}){
 const {bay=3.6,h=4.9,depth=3.4,mat='Barrel',tint=T.ember,back=false,top='roof',lamps=true,floor=true,w=.62,against=false}=o,n=max(1,round(L/bay)),k=L/n,r=(k-w)/2,spring=h-1.15-min(r,1.5)
 const q=Array.from({length:n},(_,i)=>P.open((i+.5)*k,k-w,0,spring,{rise:min(r,1.5),n:14}))
 const face=(g,f)=>{P.wall(g,0,L,0,h,q,{t:.5,back:true});for(const e of q)P.surround(g,e,{w:.2,proud:.08,sill:false,feet:false});for(let i=0;i<=n;i++)P.column(g,max(.2,min(L-.2,i*k)),-.12,0,spring+.1,.2,{n:10})}
 face(b);if(against){}else if(!back)b.at(L,depth,0,180,face);else{const g0=rows(L,[[0,2.3,1.5]],k*1.0,.2);b.at(0,depth,0,0,g=>{P.wall(g,0,L,0,h,g0,{t:.2});for(const e of g0){P.surround(g,e,{sill:false,w:.2});P.glaze(g,e,{frame,y:.12})}});b.solid(L/2,depth+.2,0,L,.4,h)}
 if(floor)b.face([[-.2,-.5,.05],[L+.2,-.5,.05],[L+.2,depth+.5,.05],[-.2,depth+.5,.05]],'Paving','f6e2c2')
 b.face([[0,.5,h-.5],[0,depth-.0,h-.5],[L,depth-.0,h-.5],[L,.5,h-.5]],'Wood','f0cda6')
 for(const [y,a,x] of [[0,0,0],[depth,180,L]]){if((back||against)&&a)continue;b.at(x,y,0,a,g=>P.crown(g,[[0,0,h-.42],[L,0,h-.42]],.75,{closed:false,step:.6}))}
 if(top==='roof')P.ridge(b,[[-.1,depth/2,h+.1],[L+.1,depth/2,h+.1]],depth/2,1.25,mat,tint,{over:.5,cap:mat,capTint:tint})
 else{b.box(L/2,depth/2,h-.02,L,depth+.2,.2,'Trim','f1dcb4',{skip:'b'});if(against)for(const x of [.1,L-.1])P.balustrade(b,[x,.1,h+.16],[x,depth,h+.16],{step:.42});for(const y of against?[.0]:[-.15,depth+.15])P.balustrade(b,[0,y,h+.16],[L,y,h+.16],{step:.42})}
 for(let i=0;i<n;i+=2)if(lamps)P.hanging(b,(i+.5)*k,depth/2,h-.5,.4,.24,{light:o.light!==false&&i%4===0,range:8,power:.9})
 for(let i=0;i<=n;i++)for(const y of back||against?[.1]:[.1,depth-.1])b.solid(i*k,y,0,.7,.7,h)
}
// A round light in a wall that looks along -y.
function oculus(b,z,r){const uv=p=>[(p[0]+r)/3,(p[2]-z+r)/3],c=[0,-.04,z];b.hoop([0,-.06,z],r,.08,[1,0,0],[0,0,1],'Trim',T.trim,24,6);for(let i=0;i<16;i++){const f=[c,...[i,i+1].map(k=>[r*cos(TAU*k/16),-.04,z+r*sin(TAU*k/16)])];b.face(f,'Glow','ffffff',{uv:f.map(uv)})}for(const a of [0,PI/3,2*PI/3])b.bar([r*cos(a),-.06,z+r*sin(a)],[-r*cos(a),-.06,z-r*sin(a)],.05,.04,'Iron',frame)}
function pediment(b,w,z,h,d,mat,tint,o={}){
 // The gable end of a small roof that runs back from the wall, with a round light.
 P.ridge(b,[[0,-.25,z],[0,d,z]],w/2,h,mat,tint,{over:.35,cap:mat,capTint:tint});b.at(0,-.25,0,0,g=>oculus(g,z+h*.36,h*.2))
 if(o.finial!==false)P.finial(b,0,-.2,z+h+.1,.6)
}
// How high over the Meridian's ground its skywalk leaves.
const SKYDOOR=3.2
// The observatory: an octagon, a ribbed dome, a drum, a deck and the great telescope.
function meridian(b){
 grounded(b);const r=10,a=r*cos(PI/8),s=2*r*sin(PI/8),h=8.8
 for(let i=0;i<8;i++){const yaw=i*45
  b.at(a*sin(yaw/D),-a*cos(yaw/D),0,yaw,g=>{
   const main=i===0,sky=i===2,q=main?P.open(0,4.2,0,3.4):sky?P.open(2.0,1.9,1.3,4.4):P.open(0,3.4,1.2,4.8),way=sky&&P.open(-1.1,1.9,SKYDOOR,SKYDOOR+1.9)
   P.wall(g,-s/2,s/2,0,h,sky?[q,way]:[q],{t:.6});if(sky){P.surround(g,way,{sill:false,w:.32,proud:.14});P.door(g,way)}if(main){P.surround(g,q,{sill:false,w:.5,proud:.2});P.voussoirs(g,{...q,w:5.2,rise:2.6},{w:.5,count:15});P.glaze(g,{...q,sill:0},{frame:'8a6234',across:4,up:3});g.hoop([0,.15,3.6],1.0,.07,[1,0,0],[0,0,1],'Gold','ffffff',36,7);g.hoop([0,.15,3.6],.74,.035,[1,0,0],[0,0,1],'Gold','ffffff',32,6);for(let i=0;i<8;i++){const t=i*PI/4,R=i%2?.74:1.28,w=i%2?.09:.15,q=(r,e)=>[r*cos(t+e),.07,3.6+r*sin(t+e)],m=[0,.0,3.6];for(const [e,c] of [[-.39,'d99a3c'],[.39,'ffe0a0']]){const f=[m,q(R,0),q(w,e)];g.sheet(f,'Gold',c)}}for(const k of [-1,1])P.sconce(g,k*3.1,2.6)}
   else{P.window(g,q,{frame,mat:i%2?'GlowTeal':'Glow',surround:{w:.38,proud:.14}})}
   P.plinth(g,[[-s/2,0,0],[s/2,0,0]],.9,.18,'ecd6ac',false);P.band(g,[[-s/2,0,6.9],[s/2,0,6.9]],.14,.28,T.trim,'Trim',false)
   g.solid(0,.4,0,s,1,h)})
  const A=(yaw-22.5)/D;P.column(b,(r+.25)*sin(A),-(r+.25)*cos(A),0,h-.7,.48,{gilt:true,n:16});P.finial(b,(r+.45)*sin(A),-(r+.45)*cos(A),h+.3,.8)
 }
 for(const [x,e] of [[-1,-1],[1,1]])b.at(x*4.0,-a-.35,0,0,g=>P.banner(g,0,0,7.2,1.2,4.2))
 const oct=Array.from({length:8},(_,i)=>{const A=(i*45-67.5)/D;return [r*cos(A),r*sin(A),h-.6]});P.crown(b,oct,1.2,{step:.6})
 b.lathe([[r+.2,h+.25],[r*.92,h+.35]],8,'Trim',T.trim,{from:22.5,to:382.5,facet:true})
 // Dome.
 const R=9.1,H=6.6,dome=Array.from({length:13},(_,i)=>{const t=i/12*PI/2*.86;return [R*cos(t),h+.35+.7+H*sin(t)]})
 b.lathe([[R+.25,h+.3],[R+.25,h+.95],[R,h+1.05]],48,'Trim',T.trim);b.lathe(dome,48,'Seam',T.lagoon,{turns:24})
 for(let i=0;i<16;i++){const A=TAU*i/16;for(let j=0;j<12;j++){const p=dome[j],q=dome[j+1];b.bar([p[0]*cos(A),p[0]*sin(A),p[1]+.03],[q[0]*cos(A),q[0]*sin(A),q[1]+.03],.17,.17,i%2?'Seam':'Gold',i%2?T.lagoon:'ffffff')}}
 for(const j of [4,8]){const p=dome[j];b.hoop([0,0,p[1]],p[0]+.02,.07,[1,0,0],[0,1,0],'Gold','ffffff',64,6)}
 // Drum with its ring of lights, and the deck.
 const z=dome.at(-1)[1]-.3,rd=3.3
 b.lathe([[rd+.8,z-.3],[rd+.8,z+.3],[rd+.3,z+.5]],24,'Trim',T.trim);for(let i=0;i<8;i++){const yaw=i*45+22.5,ap=rd*cos(PI/8),w=2*rd*sin(PI/8);b.at(ap*sin(yaw/D),-ap*cos(yaw/D),z,yaw,g=>{const q=P.open(0,1.5,.9,2.7);P.wall(g,-w/2,w/2,0,4.6,[q],{t:.3});P.window(g,q,{frame,mat:'GlowTeal',across:2,up:2})});const A=(yaw-22.5)/D;P.column(b,(rd+.15)*sin(A),-(rd+.15)*cos(A),z+.3,4.0,.2,{n:10,gilt:true})}
 const zd=z+4.6;b.lathe([[rd,zd-.5],[rd+.5,zd-.3],[rd+1.0,zd+.1],[rd+2.0,zd+.35],[rd+2.1,zd+.7],[0,zd+.72]],32,'Trim',T.trim,{crease:30})
 for(let i=0;i<16;i++){const A=TAU*i/16,B=TAU*(i+1)/16,q=rd+1.8;P.balustrade(b,[q*cos(A),q*sin(A),zd+.7],[q*cos(B),q*sin(B),zd+.7],{step:.34,pier:9,solid:false});if(i%4===2)P.finial(b,q*cos(A),q*sin(A),zd+1.8,.5)}
 for(const yaw of [45,135,-45,-135,0])b.at((rd+2.1)*sin(yaw/D),-(rd+2.1)*cos(yaw/D),0,yaw,g=>P.banner(g,0,0,zd+.5,.9,2.6,{off:.15}))
 // Cage and spire.
 const zt=zd+.72;for(let i=0;i<8;i++){const A=TAU*(i+.5)/8;for(let j=0;j<6;j++){const f=k=>{const t=k/6;return [(2.3*(1-t)**1.6+.16)*cos(A),(2.3*(1-t)**1.6+.16)*sin(A),zt+5.6*t]};b.bar(f(j),f(j+1),.15,.15,'Gold','ffffff')}}
 for(const [q,u] of [[1.72,.95],[1.05,2.2],[.55,3.6]])b.hoop([0,0,zt+u],q,.08,[1,0,0],[0,1,0],'Gold','ffffff',28,6);b.lathe([[.3,zt+5.4],[.45,zt+5.7],[.16,zt+6.2]],14,'Gold','ffffff');P.armillary(b,0,0,zt+7.1,.95);P.finial(b,0,0,zt+8.1,.55);P.crystal(b,0,0,zt+2.2,.75);b.light(0,0,zt+2.4,{range:16,power:2.5,color:'b4e6e2'})
 // The telescope, looking up over the east.
 b.at(1.3,-.3,zt,16,g=>{
  const t=26/D,c=cos(t),s=sin(t);g.lathe([[1.3,0],[1.2,.35],[.6,.6],[.5,2.2]],18,'Brass','ffffff',{crease:35});for(const k of [-1,1])g.box(0,k*1.05,1.8,.7,.28,2.0,'Brass','ffffff');g.box(0,0,1.7,.9,2.3,.3,'Brass','ffffff')
  g.with([0,-s,c,0, 1,0,0,0, 0,c,s,3.5],k=>{k.lathe([[.0,-4.6],[.32,-4.6],[.36,-4.2],[.5,-4.1],[.5,-2.6],[.66,-2.5],[.66,-2.2],[.6,-2.1],[.74,1.4],[.86,1.5],[.86,1.9],[.78,2.0],[.92,6.2],[1.12,6.3],[1.16,7.4],[1.02,7.4],[.98,7.0]],26,'Brass','ffffff',{crease:35});for(const u of [-2.35,1.7,6.6,-4.15])k.lathe([[.0,u-.12],[u>6?1.22:u>1?.98:u>-3?.78:.58,u-.12],[u>6?1.22:u>1?.98:u>-3?.78:.58,u+.12],[0,u+.12]],26,'Gold','ffffff',{crease:35});k.lathe([[1.02,7.0],[.8,7.14],[0,7.22]],24,'GlowTeal','ffffff')})
  for(const k of [-1,1])g.hoop([0,k*1.25,3.5],.95,.09,[1,0,0],[0,0,1],'Gold','ffffff',32,6)})
 for(const A of [150,210,-35])b.at((rd+1.3)*cos(A/D),(rd+1.3)*sin(A/D),zt,A,g=>{g.lathe([[.22,0],[.08,.2],[.08,1.1]],8,'Brass','ffffff');g.bar([-.6,0,1.0],[1.2,0,1.6],.2,.2,'Brass','ffffff');g.ball(1.25,0,1.62,.17,'Gold','ffffff',8,6)})
 // Bronze arms that reach round the dome, each with its platform.
 for(const e of [-1,1])for(const [z0,q] of [[h+3.0,10.4],[h+4.4,11.2]]){const pts=Array.from({length:17},(_,i)=>{const A=(e>0?-38:218)+e*i*5.6;return [q*cos(A/D),q*sin(A/D),z0+1.6*sin(i/16*PI*.7)]});b.sweep(pts,[[-.18,-.28],[.18,-.28],[.18,.28],[-.18,.28]],'Brass','e7b98a');for(let i=0;i<17;i+=2)b.bar(pts[i],[pts[i][0]*.84,pts[i][1]*.84,pts[i][2]-1.1],.12,.12,'Brass','ffffff');const m=pts.at(-1);b.at(m[0],m[1],m[2],0,g=>{g.lathe([[.2,-.8],[1.1,-.1],[1.1,.15],[0,.16]],18,'Brass','ffffff',{crease:30});P.lamp(g,0,0,.15,.3,{light:false})})}
}
// The masters' quadrangle: four wings, arcades within, a garden with a fountain.
function faculty(b){
 grounded(b);const X=14.5,Y=10.5,half=3.1,h=5.4,tint=T.faculty,mat='Slate'
 wing(b,[[-X,-Y],[-X,Y],[X,Y],[X,-Y]],half,h,{roof:2.8,mat,tint,list:[[1.0,2.7,1.4]],bay:3.1,openings:(s,i,l)=>s==='r'?[]:null,dress:(g,s,i,l)=>{if(s==='l')for(const k of [.2,.6,.9])F.ivy(g,l*k,0,.2,1.7,3.2,i*5+round(k*9),{climb:true})}})
 const ix=X-half,iy=Y-half
 b.at(-ix,iy-2.9,0,0,g=>arcade(g,2*ix,{depth:2.9,back:true,mat,tint,bay:3.3,h:4.3,light:false}));b.at(-ix+2.9,-iy,0,90,g=>{g.at(0,0,0,0,k=>arcade(k,2*iy-2.9,{depth:2.9,back:true,mat,tint,bay:3.3,h:4.3,light:false}))});b.at(ix-2.9,iy-2.9,0,-90,g=>arcade(g,2*iy-2.9,{depth:2.9,back:true,mat,tint,bay:3.3,h:4.3,light:false}))
 b.at(-ix,-Y-1.7,0,0,g=>arcade(g,2*ix,{depth:3.4,mat,tint,bay:3.3,h:4.6,light:true}))
 // Corner pavilions and the gabled house in the middle.
 const house=(x,y,w,d,H,r,door)=>b.at(x,y,0,0,g=>{for(const [a,u,v,l] of [[0,0,-d/2,w],[90,w/2,0,d],[180,0,d/2,w],[-90,-w/2,0,d]])g.at(u,v,0,a,k=>{const q=a===0&&door?[P.open(0,3.2,0,3.2),P.open(-w*.36,1.4,1,3.1),P.open(w*.36,1.4,1,3.1),P.open(0,1.6,6.1,6.9),P.open(-w*.3,1.2,6.0,6.8),P.open(w*.3,1.2,6.0,6.8)]:rows(l,H>7?[[1,2.6,1.3],[5,6.2,1.2]]:[[1,2.8,1.4]],2.9,.5).map(e=>({...e,x:e.x-l/2})),lo=q.filter(e=>e.sill<4.6),hi=q.filter(e=>e.sill>=4.6);if(H>7){P.wall(k,-l/2,l/2,0,4.6,lo,{t:.35});P.wall(k,-l/2,l/2,4.6,H,hi,{t:.35})}else P.wall(k,-l/2,l/2,0,H,q,{t:.35});for(const e of q)P.window(k,e,{frame});P.plinth(k,[[-l/2,0,0],[l/2,0,0]],.7,.14,'ecd6ac',false);if(H>7)P.band(k,[[-l/2,0,4.5],[l/2,0,4.5]],.12,.22,T.trim,'Trim',false)});for(const sx of [-1,1])for(const sy of [-1,1])P.quoins(g,sx*w/2,sy*d/2,.7,H-1.2,sx,sy);P.crown(g,P.rectPath(-w/2,-d/2,w/2,d/2,H-.5),.85);if(door){pediment(g,w,H+.2,3.2,d+.2,mat,tint)}else P.hip(g,w,d,[[0,0],[1.2,1.7],[w/2+.5,r]],mat,tint,{over:.5,z:H+.25,trim:'Seam',ridgeTint:tint});if(!door)P.finial(g,0,0,H+r+.2,.6);g.solid(0,0,0,w,d,H)})
 house(0,Y-.4,9.5,8.2,8.4,3,true);for(const s of [-1,1]){house(s*X,-Y-.4,7.4,7.4,6.6,4.2);house(s*X,Y+.2,7.4,7.4,6.6,4.2);chimney(b,s*(X+1.5),Y-5,h+1.4,2.6,1)}
 // Garden.
 const gy=-1.5;b.face([[-ix,-iy,.03],[ix,-iy,.03],[ix,iy,.03],[-ix,iy,.03]],'Paving','ffffff')
 for(const sx of [-1,1])for(const sy of [-1,1]){const x0=sx*1.5,x1=sx*(ix-3.4),y0=gy+sy*1.4,y1=gy+sy*4.6;R.field(b,[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],.08,'Grass','ffffff');for(const [p,q] of [[[x0,y1],[x1,y1]],[[x1,y0],[x1,y1]],[[x0+sx*2.2,y0],[x1,y0]]])F.hedge(b,[...p,.05],[...q,.05],.55,.6,3);for(let i=0;i<3;i++)F.blooms(b,x0+sx*(1.2+i*1.7),y0+sy*1.7,.08,.5,i+sx*3+sy*7+20,['c79af0','f2a3cf','fff0d8'][i]);b.at(x1-sx*.9,y1-sy*.9,0,0,g=>F.cypress(g,3+sx+sy,4.2))}
 fountain(b,0,gy,1.9)
}
function fountain(b,x,y,r,o={}){
 b.at(x,y,0,0,g=>{g.lathe([[r*1.12,0],[r*1.12,.12],[r*1.0,.18],[r*.98,.5],[r*1.08,.58],[r*1.08,.68],[r*.9,.68],[r*.88,.3]],32,'Trim',T.trim,{crease:35});P.disc(g,0,0,.52,0,r*.9,'Water','ffffff',32);P.disc(g,0,0,.10,0,r*.95,'Marble','8fcac4',32);g.lathe([[.34,.3],[.2,.7],[.17,1.2],[r*.42,1.5],[r*.48,1.66],[r*.40,1.64],[.1,1.58]],20,'Trim',T.trim,{crease:40});P.disc(g,0,0,1.63,0,r*.40,'Water','ffffff',20);g.lathe([[.12,1.6],[.09,2.0],[r*.2,2.16],[.05,2.2]],14,'Gold','ffffff')
  const n=6;for(let i=0;i<n;i++){const A=TAU*i/n;for(let j=0;j<4;j++){const f=(k,s)=>{const t=k/4,q=r*(.46+.3*t);return [q*cos(A)-s*sin(A),q*sin(A)+s*cos(A),1.66-1.12*t*t]};g.face([f(j+1,-.13),f(j+1,.13),f(j,.13),f(j,-.13)],'Fall','ffffff',{uv:[[.2,1-(j+1)/4],[.8,1-(j+1)/4],[.8,1-j/4],[.2,1-j/4]]})}}
  g.solid(0,0,0,r*1.9,r*1.9,.9);if(o.light!==false)g.light(0,0,1.2,{range:7,power:1,color:'a6e2ea'})})
}
// The Rain Court: the heart of the place. The pool's middle is the origin.
function court(b){
 grounded(b);b.shade=null
 for(const [r0,r1,m,t,z] of [[7.6,8.0,'Gilt','ffffff',.034],[10.4,10.9,'Inlay','3f9a92',.034],[11.05,11.15,'Gilt','ffffff',.036],[13.9,14.0,'Gilt','ffffff',.034]])P.disc(b,0,0,z,r0,r1,m,t,96)
 for(let i=0;i<32;i++){const A=TAU*i/32,k=i%8===0?13.8:i%4===0?12.6:i%2?9.6:10.4,w=i%8===0?.5:.26,p=(r,a)=>[r*cos(a),r*sin(a),.04+i*1e-4],e=w/8;b.face([p(8.05,A-e),p(k,A),p(8.05,A)],'Gilt','ffffff');b.face([p(8.05,A),p(k,A),p(8.05,A+e)],'Gilt','ffffff')}
 // Steps round the pool, down to the water.
 b.lathe([[7.5,0],[7.5,.45],[7.0,.45],[7.0,.22],[6.4,.22],[6.4,-.0],[5.8,-.0],[5.8,-.8]],72,'Trim',T.trim,{crease:20});P.disc(b,0,0,.35,0,6.99,'Water','ffffff',64);P.disc(b,0,0,.03,2.1,5.82,'Marble','9fd6cf',64);for(const [r0,r1,m,t] of [[5.3,5.6,'Inlay','1d6f78'],[3.0,3.12,'Gilt','ffffff'],[5.15,5.22,'Gilt','ffffff']])P.disc(b,0,0,.04,r0,r1,m,t,64);for(let i=0;i<16;i++){const A=TAU*i/16,e=.055,p=(r,a)=>[r*cos(a),r*sin(a),.041];b.face([p(3.12,A-e*1.6),p(i%2?4.3:5.1,A),p(3.12,A+e*1.6)],'Inlay',i%2?'2f8f95':'1d6f78')}
 for(let i=0;i<4;i++){const A=(i*90+45)/D;b.at(6.9*cos(A),6.9*sin(A),0,i*90+45-90,g=>{for(const s of [-1,1])g.box(s*1.9,0,0,.5,1.5,.8,'Trim',T.trim,{skip:'b'});for(const s of [-1,1])P.lamp(g,s*1.9,0,.8,.24,{light:s>0,range:9,power:.4})})}
 for(let i=0;i<24;i++){const A=TAU*(i+.5)/24;b.solid(7.1*cos(A),7.1*sin(A),0,1.95,.8,1.1,{yaw:A*D+90})}
 b.lathe([[2.1,-.9],[2.1,.15],[1.7,.3],[1.2,.7],[.9,1.2],[1.15,1.45],[0,1.5]],28,'Trim',T.trim,{crease:35});b.lathe([[1.2,1.3],[1.3,1.4],[1.2,1.5]],28,'Gold','ffffff');P.armillary(b,0,0,5.1,3.9);b.light(0,0,4.6,{range:20,power:1.6,color:'b4e6e2'})
 for(let i=0;i<8;i++){const A=TAU*(i+.5)/8;for(let j=0;j<5;j++){const f=(k,s)=>{const t=k/5,q=1.2+3.4*t;return [q*cos(A)-s*sin(A),q*sin(A)+s*cos(A),1.4+2.2*t*(1-t)*1.9-1.5*t*t]};b.face([f(j+1,-.16),f(j+1,.16),f(j,.16),f(j,-.16)],'Fall','ffffff',{uv:[[.2,1-(j+1)/5],[.8,1-(j+1)/5],[.8,1-j/5],[.2,1-j/5]]})}}
}
// A covered walk: columns and arches on both sides, painted trusses, a glazed copper roof.
function cover(b,L,o={}){
 const w=4.6,h=4.3,bay=3.9,n=round(L/bay),k=L/n,r=(k-.5)/2
 for(const s of [0,1])b.at(s?L:0,s?w:0,0,s?180:0,g=>{const q=Array.from({length:n},(_,i)=>P.open((i+.5)*k,k-.5,0,2.75,{rise:min(r,1.25),n:12}));P.wall(g,0,L,0,h,q.map(e=>e),{t:.5,back:true});for(const e of q)P.surround(g,e,{w:.2,proud:.07,sill:false,feet:false});P.crown(g,[[0,0,h-.4],[L,0,h-.4]],.7,{closed:false,step:.65});for(let i=0;i<=n;i++)P.column(g,max(.1,min(L-.1,i*k)),-.05,0,2.9,.26,{n:12})})
 for(let i=0;i<=n;i++){const x=max(.2,min(L-.2,i*k));for(const s of [0,w])b.solid(x,s?w-.1:.1,0,.8,.8,h);for(const e of [-1,1]){const p=Array.from({length:9},(_,j)=>{const a=j/8*PI/2;return [x,w/2+e*(w/2-.55-(w/2-.55)*(1-cos(a))),2.9+2.2*sin(a)]});b.sweep(p,[[-.09,-.08],[.09,-.08],[.09,.08],[-.09,.08]],'Iron',frame,{up:[1,0,0]});b.box(x,w/2+e*(w/2-.57),2.74,.34,.36,.2,'Trim',T.trim);b.box(x,w/2+e*(w/2-.53),2.56,.24,.24,.2,'Trim',T.trim)}b.bar([x,.5,h+.05],[x,w-.5,h+.05],.14,.16,'Iron',frame);if(i<n&&i%2===0)P.hanging(b,(i+.5)*k,w/2,h+1.3,1.1,.27,{range:9,power:1.1,light:i%4===0})}
 b.face([[-.1,-.6,.05],[L+.1,-.6,.05],[L+.1,w+.6,.05],[-.1,w+.6,.05]],'Paving','f6e2c2')
 const W=w/2+.65,H=1.75;for(const s of [-1,1]){const at=(x,t,e=0)=>[x,w/2+s*W*(1-t),h+.02+lerp(-.35,H,t)+e],m=round(L/1.0);const f=[at(-.3,0),at(L+.3,0),at(L+.3,1),at(-.3,1)];b.face(s<0?f:f.slice().reverse(),'Seam',T.copper);b.face((s<0?f.slice().reverse():f).map(p=>[p[0],p[1],p[2]-.04]),'GlassTeal','ffffff');for(let i=0;i<=m;i++)b.bar(at(L*i/m,0,.02),at(L*i/m,1,.02),.06,.10,'Iron','3a8a7e');for(const t of [0,.5])b.bar(at(-.3,t,.02),at(L+.3,t,.02),.10,.12,'Iron','3a8a7e')}
 b.bar([-.3,w/2,h+H+.08],[L+.3,w/2,h+H+.08],.2,.2,'Gold','ffffff');for(let i=0;i<=n;i+=3)P.finial(b,min(L,i*k),w/2,h+H+.1,.55)
}
// An aqueduct that is walked on. Deck at z, its arches stand on the ground. Runs along x.
function skywalk(b,L,o={}){
 // `south`, `north`: the stretch of each side that has a wall and a rail; `shut`: the far end has one too. So two of them make a corner.
 const {z=5.6,w=3.6,south=[0,L],north=[0,L],shut=false,bays=round(L/6.5)}=o,n=max(1,bays),k=L/n,r=min((k-1.2)/2,z-2.6),spring=z-1.0-r
 const arch=i=>P.open((i+.5)*k,2*((k-1.2)/2),0,spring,{rise:r,n:18}),half=(k-1.2)/2
 for(const s of [0,1]){const [a,c]=s?north:south;b.at(s?L:0,s?w:0,0,s?180:0,g=>{const q=Array.from({length:n},(_,i)=>arch(i)),u=s?L-c:a,v=s?L-a:c;P.wall(g,0,L,0,z,q,{t:.5,back:true});for(const e of q)P.surround(g,e,{w:.3,proud:.1,sill:false,feet:false});P.crown(g,[[u,0,z-.55],[v,0,z-.55]],.9,{closed:false,step:.65});for(let i=0;i<=n;i++)P.pilaster(g,max(.3,min(L-.3,i*k)),0,z-.6,.6,.16);if(v-u>.5)P.balustrade(g,[u,.1,z],[v,.1,z],{step:.4,pier:3.2})})}
 for(let i=0;i<n;i++)for(let j=0;j<18;j++){const f=m=>{const a=PI*m/18;return [(i+.5)*k-half*cos(a),spring+r*sin(a)]},A=f(j),B=f(j+1);b.face([[A[0],w-.5,A[1]],[B[0],w-.5,B[1]],[B[0],.5,B[1]],[A[0],.5,A[1]]],'Ashlar','e8d6b2')}
 for(let i=0;i<=n;i++){const x=max(.6,min(L-.6,i*k));b.box(x,w/2,0,1.2,w-.1,z-1,'Ashlar','f3e2bd',{skip:'bt'});b.solid(x,w/2,0,1.2,w,z-1)}
 b.face([[0,0,z+.02],[L,0,z+.02],[L,w,z+.02],[0,w,z+.02]],'Paving','ffffff');b.solid(L/2,w/2,z-.5,L,w,.52)
 if(shut)b.at(L,0,0,90,g=>{P.wall(g,0,w,0,z,[]);P.crown(g,[[0,0,z-.55],[w,0,z-.55]],.9,{closed:false,step:.65});P.balustrade(g,[.4,.1,z],[w,.1,z],{step:.4,pier:3.2})})
}
// The glasshouse of the herbalists.
function glasshouse(b){
 const w=11,d=20,h=4.2;b.sweep(P.rectPath(-w/2,-d/2,w/2,d/2,0),[[-.25,0],[.15,0],[.15,.8],[-.25,.8]],'Ashlar',T.stone,{closed:true});b.face([[-w/2,-d/2,.04],[w/2,-d/2,.04],[w/2,d/2,.04],[-w/2,d/2,.04]],'Paving','ffffff')
 const n=10,arch=Array.from({length:13},(_,i)=>{const a=PI*i/12;return [-w/2*cos(a),h+3.6*sin(a)]}),sec=[[-w/2,.8],...arch,[w/2,.8]]
 for(let j=0;j<=n;j++){const y=-d/2+d*j/n;for(let i=0;i<sec.length-1;i++){b.bar([sec[i][0],y,sec[i][1]],[sec[i+1][0],y,sec[i+1][1]],j%5?.10:.20,j%5?.10:.2,'Iron','3f9a86');if(j<n){const Y=y+d/n;b.face([[sec[i][0],y,sec[i][1]],[sec[i][0],Y,sec[i][1]],[sec[i+1][0],Y,sec[i+1][1]],[sec[i+1][0],y,sec[i+1][1]]].reverse(),'GlassTeal','ffffff')}}}
 for(let i=1;i<sec.length-1;i++)b.bar([sec[i][0],-d/2,sec[i][1]],[sec[i][0],d/2,sec[i][1]],.09,.09,'Iron','3f9a86');b.bar([0,-d/2,h+3.7],[0,d/2,h+3.7],.22,.22,'Gold','ffffff');for(const y of [-d/2,0,d/2])P.finial(b,0,y,h+3.75,.7)
 for(const s of [-1,1]){for(let i=-5;i<=5;i++){const x=i*w/11,z=h+3.6*Math.sqrt(max(0,1-(2*x/w)**2));b.bar([x,s*d/2,.8],[x,s*d/2,z],.08,.08,'Iron','3f9a86')}b.bar([-w/2,s*d/2,h],[w/2,s*d/2,h],.14,.14,'Iron','3f9a86');const f=[[-w/2,s*d/2,.8],[w/2,s*d/2,.8],...arch.slice().reverse().map(p=>[p[0],s*d/2,p[1]])];b.face(s<0?f:f.reverse(),'GlassTeal','ffffff');for(const x of [-1.05,0,1.05])b.box(x,s*(d/2+.2),0,x?.18:.12,.3,2.75,'Iron','2c6f62',{skip:'b'});b.box(0,s*(d/2+.2),2.72,2.36,.36,.2,'Iron','2c6f62')
  for(const x of [-.5,.5]){b.box(x,s*(d/2+.2),0,.92,.12,.8,'Wood','b98a5c',{skip:'b'});b.box(x,s*(d/2+.2),1.72,.92,.1,.07,'Iron','2c6f62');b.box(x-Math.sign(x)*.36,s*(d/2+.34),1.1,.05,.06,.24,'Gold','ffffff')}}
 for(const x of [-3.9,-1.4,1.4,3.9]){b.box(x,0,.04,1.6,d-3,.6,'Wood','e8bd92',{skip:'b'});for(let i=0;i<9;i++){const y=-d/2+2.4+i*1.9,t=hash(x,i);(t>.5?F.blooms:F.shrub)(b,x,y,.6,.6,i+round(x*9)+60,t>.5?['c79af0','f2a3cf','ffd27a','9be0d0'][round(t*37)%4]:undefined)}}
 b.solid(0,0,0,w+.4,d+.4,5);b.light(0,0,3.5,{range:13,power:2,color:'ffd9a0'})
}
// The Artificers' Workshop: one tall room, open to the dock on the east.
function workshop(b){
 grounded(b);const X=12,Y=7.5,h=6.6,roof=4.6,t=.5
 const sides=[[0,0,-Y,2*X,[-9,-4.5,0,4.5,9].map(x=>P.open(x,2.4,1.5,3.9))],[180,0,Y,2*X,[-9,-4.5,0,4.5,9].map(x=>P.open(x,2.4,1.5,3.9))],[90,X,0,2*Y,[P.open(0,8.2,0,1.9,{n:24})]],[-90,-X,0,2*Y,[P.open(0,2.6,0,2.7),P.open(-4.9,1.9,1.5,3.7),P.open(4.9,1.9,1.5,3.7)]]]
 for(const [a,x,y,l,q] of sides)b.at(x,y,0,a,g=>{P.wall(g,-l/2,l/2,0,h,q,{t,back:true});for(const e of q){if(e.w>8){P.surround(g,e,{sill:false,w:.5,proud:.2});P.voussoirs(g,{...e,w:9.2,rise:4.6},{w:.5,count:21});g.at(0,t,0,180,k=>P.surround(k,e,{sill:false,w:.4,proud:.12}))}else if(e.sill===0){P.surround(g,e,{sill:false,w:.36});g.box(-2.2,.1,0,1.2,.12,3.4,'Wood','e0b48c')}else{P.window(g,e,{frame,mat:'StainedTeal',both:true,across:3,up:2});g.at(0,t,0,180,k=>P.surround(k,{...e,x:-e.x},{w:.22,proud:.07}))}}P.crown(g,[[-l/2,0,h-.5],[l/2,0,h-.5]],.9,{closed:false});if(l<20){const n=1;g.face([[-l/2,0,h],[l/2,0,h],[0,0,h+roof]],'Ashlar',T.stone);g.face([[l/2,t,h],[-l/2,t,h],[0,t,h+roof]],'Ashlar','fff3da')}
  P.plinth(g,a===90?[[4.2,0,0],[l/2,0,0]]:[[-l/2,0,0],[a===-90?-1.4:l/2,0,0]],.8,.15,'ecd6ac',false)})
 b.solid(0,-Y+.25,0,2*X,.6,h);b.solid(0,Y-.25,0,2*X,.6,h);for(const s of [-1,1]){b.solid(X-.25,s*5.9,0,.6,3.3,h);b.solid(-X+.25,s*4.5,0,.6,6.1,h)}
 b.face([[-X,-Y,.03],[X,-Y,.03],[X,Y,.03],[-X,Y,.03]],'Marble','ffffff')
 // Tiles below, glass in the middle of the upper slope.
 const W=Y+.8,drop=-.8*roof/Y,at=(x,s,u,e=0)=>[x,s*W*(1-u),h+.1+lerp(drop,roof,u)+e],sk=[.50,.94]
 for(const s of [-1,1]){const quad=(x0,x1,u0,u1,m,tint,e=0,flip=false)=>{const f=[at(x0,s,u0,e),at(x1,s,u0,e),at(x1,s,u1,e),at(x0,s,u1,e)];b.face((s<0)!==flip?f:f.reverse(),m,tint)}
  const A=-X-.6,B=X+.6;for(const [x0,x1,u0,u1] of [[A,B,0,sk[0]],[A,-8,sk[0],1],[8,B,sk[0],1],[-8,8,sk[1],1]]){quad(x0,x1,u0,u1,'Barrel',T.workshop);quad(x0,x1,u0,u1,'Wood','ffe0bd',-.16,true)}
  quad(-8,8,sk[0],sk[1],'GlassTeal','ffffff',-.02);for(let i=0;i<=10;i++)b.bar(at(-8+1.6*i,s,sk[0]),at(-8+1.6*i,s,sk[1]),.11,.14,'Iron','3a8a7e');for(const u of [sk[0],.72,sk[1]])b.bar(at(-8,s,u),at(8,s,u),.12,.14,'Iron','3a8a7e');for(const x of [A,B])b.bar(at(x,s,0,-.06),at(x,s,1,-.06),.18,.28,'Trim',T.trim);b.bar(at(A,s,0,-.08),at(B,s,0,-.08),.2,.2,'Trim',T.trim)}
 b.bar([-X-.6,0,h+roof+.18],[X+.6,0,h+roof+.18],.3,.26,'Barrel',T.workshop);chimney(b,-8.6,4.2,h+1.4,5.2,1.8);P.finial(b,X+.5,0,h+roof+.2,.8)
 // Trusses.
 const yi=Y-t;for(const x of [-9.2,-4.6,0,4.6,9.2]){for(const s of [-1,1]){const z=u=>h+.1+lerp(drop,roof,1-abs(u)/W);b.bar([x,s*yi,z(yi)-.45],[x,0,z(0)-.45],.3,.36,'Iron','24715f');const p=Array.from({length:11},(_,j)=>{const a=j/10*PI/2;return [x,s*(yi-.15-4.7*(1-cos(a))),3.9+4.6*sin(a)]});b.sweep(p,[[-.14,-.12],[.14,-.12],[.14,.12],[-.14,.12]],'Iron','2a8069',{up:[1,0,0]});P.column(b,x,s*(yi-.18),2.9,1.1,.2,{gilt:true});b.ball(x,s*(yi-.18),2.85,.22,'Gold','ffffff',10,6)}b.bar([x,-4.0,h+.95],[x,4.0,h+.95],.22,.26,'Iron','2a8069');b.ball(x,0,h+.95,.2,'Gold','ffffff',10,6)}
 for(const x of [-6.9,-2.3,6.9])P.hanging(b,x,x<-5?2:-1.6*Math.sign(x),h+1.6,1.9,.48,{range:14,power:2});for(const [x,s] of [[-6.9,1],[-2.3,1],[2.3,1],[6.9,1],[-6.9,-1],[6.9,-1]])b.at(x,s*yi,0,s>0?0:180,g=>P.banner(g,0,0,h-.6,1.0,3.0,{still:true}));for(const s of [-1,1])b.at(X-t,s*5.9,0,90-180,g=>{P.sconce(g,0,2.5)})
 for(const [x,z,w] of [[-11.45,0,0]])for(const y of [4.4,6.0]){b.face([[-X+t+.04,y-.7,3.9],[-X+t+.04,y+.7,3.9],[-X+t+.04,y+.7,6.1],[-X+t+.04,y-.7,6.1]],'Scroll','ffffff',{uv:[[0,0],[1,0],[1,1],[0,1]]})}
}
module.exports={grounded,rows,wing,skylight,chimney,dormer,pediment,oculus,arcade,SKYDOOR,meridian,faculty,fountain,court,cover,skywalk,glasshouse,workshop}
