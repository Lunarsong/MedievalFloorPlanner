// The Ember Wing: two storeys of rooms in a horseshoe about a court for duels, open to the Rain Court. A gallery runs
// round the court below and a second one above it; open stairs climb the two arms; a lantern with a fire that never goes
// out stands over the bow. Drawn about its own origin, its ground at 0, the opening to the east.
const P=require('./parts.cjs'),F=require('./flora.cjs'),R=require('./terrain.cjs'),S=require('./furnish.cjs'),B=require('./buildings.cjs'),{theme:T}=require('./materials.cjs')
const {lerp,hash,PI,TAU}=require('./core.cjs'),{sin,cos,abs,max,min,round,hypot,atan2,sqrt}=Math
const D=180/PI,frame='2c6f62',{grounded,rows,wing,chimney,pediment,oculus}=B
// The measures: the bow's radius, how far the arms reach, the floors and the eaves; from the bow's line inwards the rooms'
// wall, the columns' line and the edge of the court.
const cx=-.5,r=17,E=21,n=14,G=.9,U=5.2,h=9.6,OUT=4,WALL=-1.2,EDGE=-4.2,half=PI/n/2,M=n+2
// The horseshoe's line, `s` outside its middle: from the north east end round the west to the south east one.
const bow=s=>[[E,r+s],...Array.from({length:n+1},(_,i)=>{const a=PI/2+PI*i/n,q=i&&i<n?r+s/cos(half):r+s;return [cx+q*cos(a),q*sin(a)]}),[E,-r-s]]
const edges=(b,s,fn)=>{const p=bow(s);for(let i=0;i<=M-1;i++){const a=p[i+1],c=p[i],l=hypot(a[0]-c[0],a[1]-c[1]);b.at(a[0],a[1],0,atan2(c[1]-a[1],c[0]-a[0])*D,g=>fn(g,l,i))}}
const strip=(b,s,e,z,mat,tint,down)=>{const p=bow(s),q=bow(e);for(let i=0;i<M;i++){const f=[[...q[i],z],[...p[i],z],[...p[i+1],z],[...q[i+1],z]];b.face(down?f.reverse():f,mat,tint)}}
// What stops a walker at a wall: all of it but the openings that are walked through.
const stop=(g,x0,x1,z0,z1,list=[],y=.2,t=.4)=>{let at=x0;for(const q of list.filter(q=>q.void||q.door==='hung').sort((a,c)=>a.x-c.x)){const l=q.x-q.w/2,e=q.x+q.w/2;if(l-at>.05)g.solid((at+l)/2,y,z0,l-at,t,z1-z0);const k=P.top(q);if(z1-k>.05)g.solid(q.x,y,k,q.w,t,z1-k);if(q.sill-z0>.05)g.solid(q.x,y,z0,q.w,t,q.sill-z0);at=e}if(x1-at>.05)g.solid((at+x1)/2,y,z0,x1-at,t,z1-z0)}
const south=M-1,room={back:true,inner:'Trim',innerTint:'fff1d6'},glass={frame,mat:'Stained',both:true,y:.2}

function ember(b){
 grounded(b);const two=[[1.5,3.4,1.5],[6.2,7.7,1.3]]
 wing(b,bow(-.1),4.1,h,{roof:3.7,tint:T.ember,list:two,bay:3.6,band:5.1,curve:.4,pil:false,ends:false,skin:room,glaze:{mat:'Stained',both:true,y:.2},seen:s=>s==='r',
  openings:(s,i,l)=>s==='r'&&(i===south||i===0)?rows(l,[[1.4,3.5,2.0],[6.1,7.6,1.7]],4.3):null,
  dress:(g,s,i,l)=>{if(s==='r'&&i===south)for(const x of [.31,.69])P.banner(g,x*l,0,h-.8,1.25,3.6);if(s==='r'){P.pilaster(g,.02,.8,h-1.3,.62,.2);if(i&&i<south&&i%3===1)F.ivy(g,l*.1,0,.2,1.7,5.4,i*5,{climb:true});if(i===south)P.pilaster(g,l-.35,.8,h-1.3,.6,.2)}}})
 // The two ends of the arms: the gallery's arch below, its balcony's above, and the rooms' lights.
 for(const s of [-1,1]){const l=OUT-EDGE,flip=x=>s>0?x:l-x
  b.at(E,s>0?r+EDGE:-r-OUT,0,90,g=>{const lo=[P.open(flip(1.5),1.7,G,3.4,{void:true}),P.open(flip(5.8),2.0,1.5,3.4)],hi=[P.open(flip(1.5),1.7,U,7.6,{void:true}),P.open(flip(5.8),1.7,6.2,7.6)]
   P.wall(g,0,l,0,5.1,lo,{t:.4,...room});P.wall(g,0,l,5.1,h,hi,{t:.4,...room});P.band(g,[[0,0,5.0],[l,0,5.0]],.13,.24,T.trim,'Trim',false);P.crown(g,[[0,0,h-.5],[l,0,h-.5]],.85,{closed:false,step:.6});P.plinth(g,s>0?[[2.4,0,0],[l,0,0]]:[[0,0,0],[l-2.4,0,0]],.8,.14,'ecd6ac',false)
   for(const q of [...lo,...hi])if(q.void){P.surround(g,q,{sill:false,w:.28});g.at(0,.4,0,180,k=>P.surround(k,{...q,x:-q.x},{sill:false,w:.2,proud:.06}))}else P.window(g,q,{...glass,surround:{w:.3,proud:.12}})
   stop(g,0,l,0,h,[lo[0]]);g.at(flip(1.5),-1.5,0,0,k=>P.stairs(k,0,0,0,2.0,G,1.5))
   g.box(flip(1.5),-.55,U-.22,2.6,1.1,.22,'Trim',T.trim);for(const e of [-.85,.85])g.box(flip(1.5)+e,-.4,U-.75,.22,.75,.55,'Trim',T.trim,{chamfer:.05});g.solid(flip(1.5),-.55,U-.22,2.6,1.1,.22);P.balustrade(g,[flip(1.5)-1.15,-.95,U],[flip(1.5)+1.15,-.95,U],{h:.8,step:.3,pier:3});for(const e of [-1.15,1.15])g.solid(flip(1.5)+e,-.5,U,.2,.9,1.2)})}
 for(const s of [-1,1])b.at(E,s*(r-.1),0,90,g=>{oculus(g,h+1.45,.55);P.finial(g,0,.1,h+3.85,.8)})
 for(const x of [3.4,11.2,18])b.at(cx+x,-r-OUT-.06,0,0,g=>pediment(g,4.3,h+.1,2.1,4,'Barrel',T.ember,{finial:x>10&&x<12}))
 for(const [x,y] of [[-12.4,11.6],[6,r+.2],[-12.4,-11.6],[8,-r-.1],[16.5,r+.2]])chimney(b,x,y,h+2.6,2.5,1.2)
 // The rooms' wall: arches that lead in, and lights between them, on both floors.
 edges(b,WALL,(g,l,i)=>{
  const arm=i===0||i===south,bays=arm?7:1,w=l/bays,lo=[],hi=[]
  for(let k=0;k<bays;k++){const x=(k+.5)*w,way=arm?k===1||k===4:i%4===2||i===n-1;lo.push(way?P.open(x,1.6,G,3.2,{void:true}):P.open(x,1.4,G+.8,3.2));hi.push(way?P.open(x,1.5,U,7.5,{void:true}):P.open(x,1.2,U+.9,7.5))}
  P.wall(g,0,l,0,U-.3,lo,{t:.35,...room});P.wall(g,0,l,U-.3,h-.4,hi,{t:.35,...room})
  for(const q of [...lo,...hi])if(q.void){P.surround(g,q,{sill:false,w:.24});g.at(0,.35,0,180,k=>P.surround(k,{...q,x:-q.x},{sill:false,w:.18,proud:.06}))}else P.window(g,q,{...glass,across:2,up:2,surround:{w:.2,proud:.08}})
  stop(g,0,l,0,U-.3,lo,.17,.35);stop(g,0,l,U-.3,h,hi,.17,.35)
  if(!arm&&i%2===1)P.sconce(g,0,G+2.1,{light:false});if(arm)for(let k=1;k<bays;k+=2)P.sconce(g,k*w,G+2.1,{light:false})
 })
 // Floors and ceilings of the rooms and of the two galleries, and what carries them.
 strip(b,OUT-.35,WALL+.3,G+.01,'Wood','f0cda6');strip(b,OUT-.35,WALL+.3,U-.31,'Wood','e2bd92',true);strip(b,OUT-.35,WALL+.3,U+.01,'Wood','f4d4ae');strip(b,OUT-.35,WALL+.3,h-.4,'Wood','e2bd92',true)
 strip(b,WALL,EDGE-.3,G,'Paving','ffeccb');strip(b,WALL,EDGE+.2,U-.32,'Wood','d9a878',true);strip(b,WALL,EDGE-.05,U+.012,'Paving','ffe9c8');strip(b,WALL,EDGE+.2,h-.55,'Wood','d9a878',true)
 edges(b,EDGE,(g,l,i)=>{const k=i===0||i===south?1:1.6;g.solid(l/2,(OUT-EDGE)/2-.15,0,l*k,OUT-EDGE+.3,G);g.solid(l/2,(OUT-EDGE)/2,U-.3,l*k,OUT-EDGE,.31)})
 // The columns, floor by floor, with the crimson hung between them.
 edges(b,EDGE,(g,l,i)=>{
  const arm=i===0||i===south,k=arm?7:1,w=l/k
  P.wall(g,-.01,l+.01,U-.95,U,[],{t:.4,back:true});g.face([[0,.4,U-.95],[l,.4,U-.95],[l,0,U-.95],[0,0,U-.95]],'Trim','e9d3a6');P.crown(g,[[0,0,U-.5],[l,0,U-.5]],.8,{closed:false,step:.6})
  P.wall(g,-.01,l+.01,h-1.0,h,[],{t:.4,back:true});g.face([[0,.4,h-1.0],[l,.4,h-1.0],[l,0,h-1.0],[0,0,h-1.0]],'Trim','e9d3a6');P.crown(g,[[0,0,h-.5],[l,0,h-.5]],.85,{closed:false,step:.6})
  // The rail of the upper gallery; the stairs come up where it stops.
  const gap=arm?[i===0?0:l-2.35,i===0?2.35:l]:null;for(const [u,v] of gap?(i===0?[[gap[1],l]]:[[0,gap[0]]]):[[0,l]])P.balustrade(g,[u,.2,U],[v,.2,U],{h:.78,step:.3,pier:3.1,ends:arm})
  for(let j=0;j<=k;j++){if(j===k&&i>0)continue;P.column(g,j*w,.2,G,U-.95-G,.2);P.column(g,j*w,.2,U,h-1.0-U,.15);g.solid(j*w,.2,G,.5,.5,U-G);g.solid(j*w,.2,U,.4,.4,h-U)
   if(j<k){for(const [z,d,tint] of [[U-.95,.85,'a52c3a'],[h-1.0,.62,'8e2431']]){const f=t=>[j*w+w*(.06+.88*t),.1+.12*sin(t*17),z-.08-d*sin(PI*t)**.8];for(let m=0;m<8;m++){const u=f(m/8),v=f((m+1)/8);g.sheet([u,v,[v[0],v[1],z],[u[0],u[1],z]],'Cloth',m%2?'8e2431':tint)}for(const t of [.06,.94]){g.ball(j*w+w*t,.1,z-.18,.09,'Gold','ffffff',8,5);g.bar([j*w+w*t,.1,z-.25],[j*w+w*t,.1,z-.65],.05,.05,'Cloth','8e2431')}}
    if((i+j)%2===0){P.hanging(g,(j+.5)*w,1.5,U-.35,.5,.2,{light:(i+j)%4===0,range:8,power:1.0});P.hanging(g,(j+.5)*w,1.5,h-.55,.7,.18,{light:(i+j)%8===0,range:8,power:.9})}}}
 })
 // Walls across the rooms, where the arms meet the bow, each with an arch.
 for(const s of [-1,1])b.at(cx,s>0?r+WALL+.3:-r-OUT+.35,0,90,g=>{const l=OUT-WALL-.65;for(const [z0,z1,f] of [[G,U-.3,G],[U,h-.4,U]]){const q=[P.open(l/2,1.7,f,f+2.1,{void:true})];P.wall(g,0,l,z0,z1,q,{t:.3,y:-.15,mat:'Trim',tint:'fff1d6',...room});for(const e of [0,180])g.at(0,e?.15:-.15,0,e,k=>P.surround(k,{...q[0],x:e?-l/2:l/2},{sill:false,w:.2,proud:.06}));stop(g,0,l,z0,z1,q,0,.3)}})
 // The court: its floor, and stone seats that step down round the bow.
 const arc=bow(0).slice(1,-1),floor=[[E,r+EDGE],...bow(EDGE-.3).slice(1,-1),[E,-r-EDGE]]
 b.face(floor.map(p=>[...p,.07]),'Paving','ffffff');b.face([[E-.01,-r-EDGE,.06],[E+3,-r-EDGE,.06],[E+3,r+EDGE,.06],[E-.01,r+EDGE,.06]],'Paving','ffffff')
 b.sweep(arc.map(p=>[...p,0]),[[EDGE-.3,G],[EDGE-.3,.62],[EDGE-.75,.62],[EDGE-.75,.345],[EDGE-1.2,.345],[EDGE-1.2,.07],[EDGE-1.5,.07]],'Trim','f8e4bd',{open:true})
 edges(b,EDGE,(g,l,i)=>{if(i>0&&i<south)g.solid(l/2,-.75,0,l,.9,.5);else{g.face([[0,-.3,.07],[l,-.3,.07],[l,-.3,G],[0,-.3,G]],'Trim','f8e4bd');P.band(g,[[0,-.3,G-.2],[l,-.3,G-.2]],.08,.2,T.trim,'Trim',false)}})
 for(const a of [0,48,-48])b.at(cx,0,0,a+90,g=>P.stairs(g,0,r+EDGE-1.9,.07,2.2,G-.07,1.65))
 // The stairs to the upper gallery: along each arm, out in the court, with a landing at the bow's shoulder.
 for(const s of [-1,1]){const y=s*(r+EDGE-1.15),x0=11.4,run=9.6,x1=x0-run
  b.at(x0,y,0,90,g=>P.stairs(g,0,0,.07,2.0,U-.07,run,{under:.07}))
  b.box(x1-1.15,y,.0,2.3,2.0,U-.02,'Ashlar','f3e2bd',{skip:'b',chamfer:0});b.box(x1-1.15,y,U-.02,2.36,2.06,.03,'Paving','ffffff',{chamfer:0});b.box(x1-1.15,y,U-.34,2.5,2.2,.26,'Trim',T.trim);b.solid(x1-1.15,y,0,2.3,2.2,U)
  b.at(x1-1.15,y-s*1.0,0,s>0?0:180,g=>{const q=P.open(0,1.2,.07,2.6);g.face([[-.6,-.02,.07],[.6,-.02,.07],...Array.from({length:13},(_,i)=>{const a=PI*i/12;return [.6*cos(a),-.02,2.6+.6*sin(a)]})],'Wood','7a4a34');P.surround(g,q,{w:.22,sill:false})})
  const e=y-s*.92;P.balustrade(b,[x0-.1,e,.1],[x1,e,U],{h:.8,step:.3,pier:2.4,solid:false});P.balustrade(b,[x1,e,U],[x1-2.2,e,U],{h:.8,step:.3,pier:3});P.balustrade(b,[x1-2.2,e,U],[x1-2.2,s*(r+EDGE),U],{h:.8,step:.3,pier:3})
  for(let i=0;i<8;i++)b.solid(x0-(i+.5)*run/8,e,(i+.2)*U/8,run/8,.25,1.5)
  for(const x of [14.2,18.2])b.at(x,s*(r+EDGE-.3),0,s>0?0:180,g=>P.stairs(g,0,-1.6,.07,2.4,G-.07,1.6))
  P.lamp(b,x0+.1,e,.95,.2,{light:true,range:8,power:1})}
 // The ring for the duels, and two smaller ones for practice.
 const ring=(x,y,q,big)=>{const z=.22,k=q/6.28;b.at(x,y,.07,0,g=>g.lathe([[q+.07,0],[q+.07,.10],[q,z-.07]],72,'Trim',T.trim));P.disc(b,x,y,z,0,q,'Paving','ffe3bd',72);P.disc(b,x,y,z+.005,q-.82*k,q-.36*k,'Inlay','b5493a',72);P.disc(b,x,y,z+.005,q-.28*k,q-.18*k,'Gilt','ffffff',72);if(big){P.disc(b,x,y,z+.005,3.5,3.72,'Inlay','b5493a',56);P.disc(b,x,y,z+.005,5.2,5.28,'Gilt','ffffff',64)}P.star(b,x,y,z+.009,big?3.3:1.7,{hi:'d98a4a',lo:'a04a34'});for(const a of [0,60,-60])b.solid(x,y,0,2*q*cos(PI/6),q,z,{yaw:a});for(const s of [-1,1])P.disc(b,x+s*(big?4.4:2.5),y,z+.007,.42,.52,'Gilt','ffffff',24)}
 ring(cx,0,8.2,true);for(const s of [-1,1])ring(14.4,s*5.0,4.1)
 // Four wards about the great ring: a crystal on a gilt stem each, that keeps a stray spell in.
 for(let i=0;i<4;i++){const a=PI/4+i*PI/2,x=cx+8.95*cos(a),y=8.95*sin(a);b.at(x,y,.07,0,g=>{g.lathe([[.42,0],[.42,.14],[.24,.24],[.12,.5],[.09,1.5],[.2,1.62],[.24,1.74],[0,1.76]],16,'Brass','ffffff',{crease:40});P.crystal(g,0,0,2.25,.26,'Aether');g.hoop([0,0,2.25],.42,.03,[1,0,0],[0,.3,.95],'Gold','ffffff',28,6);g.solid(0,0,0,.7,.7,2)});b.light(x,y,2.4,{range:8,power:.8,color:'ff9a58'})}
 // Racks of staves, fires on stands, straw men to strike, and the way out to the court.
 const rack=(x,y,a)=>b.at(x,y,.07,a,e=>e.life(g=>{g.box(0,0,0,1.9,.5,.12,'Wood','b98a5c');for(const z of [.35,1.15])g.bar([-.9,0,z],[.9,0,z],.07,.09,'Wood','c99868');for(const u of [-.9,.9])g.bar([u,0,0],[u,0,1.35],.09,.09,'Wood','a87850');for(let i=0;i<6;i++)g.bar([-.7+i*.28,-.14,.1],[-.7+i*.28,.12,2.0+.1*(i%3)],.045,.045,'Wood',i%2?'e8c090':'9a6a48');g.solid(0,0,0,1.9,.6,1.6)},1.15))
 for(const s of [-1,1]){rack(4.6,s*9.2,s>0?0:180);rack(20.2,s*10.4,s>0?0:180)
  for(const [x,y] of [[9.4,s*2.2],[9.4,s*8.9],[19.8,s*1.5]])b.at(x,y,.07,0,g=>{g.lathe([[.34,0],[.34,.08],[.12,.2],[.09,.95],[.2,1.02],[.42,1.2],[.46,1.36],[.4,1.36],[.06,1.2]],18,'Brass','ffffff',{crease:40});for(let i=0;i<9;i++){const t=i*2.4,q=.28*sqrt(i/9);g.ball(q*cos(t),q*sin(t),1.3,.09,i%3?'Ember':'Iron',i%3?'ffffff':'2c2622',6,4)}g.solid(0,0,0,.7,.7,1.4)})
  b.at(E+1.9,s*5.6,0,90,g=>R.pier(g,true));P.balustrade(b,[E+1.9,s*6.5,0],[E+1.9,s*(r+EDGE-.2),0],{ends:false,step:.4,pier:9})}
 b.light(cx,0,5.0,{range:15,power:1.3,color:'ffb070'});for(const s of [-1,1])b.light(14.4,s*5,4.0,{range:9,power:.7,color:'ffb070'})
 // The lantern over the bow: eight columns, a small dome, and in it the fire.
 b.at(cx-r+.1,0,h+2.2,0,g=>{g.lathe([[2.5,0],[2.5,1.7],[2.75,1.8],[2.75,2.05],[0,2.05]],8,'Ashlar',T.stone,{facet:true});for(let i=0;i<8;i++){const a=TAU*(i+.5)/8;P.column(g,2.15*cos(a),2.15*sin(a),2.05,2.5,.16)}
  g.lathe([[2.5,4.55],[2.75,4.65],[2.8,4.9],[2.5,4.95]],32,'Trim',T.trim,{crease:35});g.lathe([[2.55,4.95],[2.45,5.5],[2.1,6.1],[1.5,6.6],[.75,6.95],[.3,7.05],[0,7.08]],24,'Barrel',T.ember,{crease:60});g.lathe([[0,4.56],[2.5,4.55]],24,'Wood','d9a878');P.finial(g,0,0,7.0,1.1)
  g.lathe([[.5,2.05],[.5,2.2],[.2,2.35],[.16,2.7],[.7,2.95],[.95,3.2],[.88,3.22],[.1,3.0]],20,'Brass','ffffff',{crease:40});for(let i=0;i<22;i++){const t=i*2.4,q=.62*sqrt(i/22);g.ball(q*cos(t),q*sin(t),3.15+.5*(1-q),.19,'Ember',i%4?'ffffff':'ffd0a0',7,5)}g.light(0,0,3.8,{range:16,power:3,color:'ff9440'})})
}

// A straw man on a post, with a round shield for a mark.
function dummy(b,seed=1){b.box(0,0,0,.9,.9,.1,'Wood','a87850');b.bar([0,0,.1],[0,0,1.75],.1,.1,'Wood','a87850');b.lathe([[.18,.75],[.26,.95],[.27,1.25],[.2,1.5],[.08,1.56]],12,'Cloth','e2c078',{crease:60});b.bar([-.55,0,1.38],[.55,0,1.38],.1,.1,'Cloth','d8b468');b.ball(0,0,1.74,.16,'Cloth','ecd08c',12,8);for(const z of [.9,1.2,1.46])b.lathe([[.275,z-.02],[.285,z],[.275,z+.02]],12,'Cloth','8e2431');b.with([1,0,0,0, 0,0,-1,-.27, 0,1,0,1.18],g=>{P.disc(g,0,0,.0,0,.2,'Paint',seed%2?'a52c3a':'28507c',20);P.disc(g,0,0,.004,.12,.2,'Paint','f4e6c8',20);P.disc(g,0,0,.004,0,.05,'Gold','ffffff',12)});b.solid(0,0,0,.7,.7,1.8)}
// What stands in the rooms: below, a hall with straw men round the bow, an armoury and a healers' room in the arms; above, rooms for lessons, with desks and seats, and a library of the art.
function rooms(b){
 const put=(x,y,z,a,f,...q)=>b.at(x,y,z,a,g=>g.life(e=>f(e,...q),1.12)),on=(s,a)=>[cx+(r+s)*cos(a),(r+s)*sin(a)],tint='a52c3a'
 const rug=(x,y,z,w,d,a=0,c=tint)=>b.at(x,y,z,a,g=>{g.box(0,0,.012,w,d,.012,'Cloth',c,{skip:'b'});g.box(0,0,.02,w-.3,d-.3,.01,'Cloth','f1e2c0',{skip:'b'});g.box(0,0,.028,w-.42,d-.42,.01,'Cloth',c,{skip:'b'})})
 for(let i=0;i<14;i++){const a=PI/2+PI*(i+.5)/14,m=a*D;if(i%2===0){put(...on(2.4,a),G,m-90,dummy,i);b.at(...on(.9,a),G,m,g=>{g.box(0,0,.01,2.6,1.9,.05,'Cloth',i%4?'b98a4a':'8e2431',{skip:'b',chamfer:.02})})}else{put(...on(3.2,a),G,m+90,S.bench);P.hanging(b,...on(1.4,a),U-.3,.5,.26,{range:8,power:1.2,light:i%4===1})}
  if(i%2){put(...on(1.6,a),U,m-90,S.study);for(const e of [-.06,.06])for(const s of [.55,2.65])put(...on(s,a+e*.9),U,m+(s<1?-90:90),S.chair)}else{put(...on(3.2,a),U,m-90,S.bookcase,i+3);P.hanging(b,...on(1.4,a),h-.4,.8,.26,{range:8,power:1.1,light:i%4===0})}}
 for(const s of [-1,1]){const y=s*(r+1.4),back=s*(r+3.3),q=s>0?0:180
  for(const x of [4,10,16]){P.hanging(b,x,y,U-.3,.5,.26,{range:9,power:1.2});P.hanging(b,x,y,h-.4,.8,.26,{range:9,power:1.1,light:x!==10})}
  if(s>0){for(const x of [1.9,6.2,10.4,14.6])put(x,back,G,q,S.shelves,x|0);for(const x of [4,12.4])put(x,y,G,0,S.workbench,x|0);put(18.6,back,G,q,S.crate);put(19.6,y+.6,G,10,S.barrel);rug(8,y,G+.01,3,2.2)}
  else{for(const x of [1.6,5.9,10.2,14.5])put(x,back+.1,G,s>0?180:0,S.bed,'f1e2c0');put(18.8,back,G,q,S.shelves,9);put(8,y+.4,G,0,S.roundtable);for(const a of [0,120,240])b.at(8,y+.4,G,a,g=>g.life(e=>e.at(0,-.95,0,0,S.chair)));put(13,y+.5,G,90,S.lowtable);put(17.6,y+.2,G,0,S.potplant,1)}
  // Above: one long room for lessons, rows of seats before an easel and a globe; and one for reading.
  if(s>0){for(const x of [4.4,6.2,8.0,9.8,11.6])for(const e of [-1.35,-.45,.45,1.35])put(x,y+.2+e,U,90,S.chair);put(1.8,y+1.2,U,60,S.easel);put(1.7,y-.9,U,0,S.globe);put(2.8,y+.2,U,90,S.desk,3);rug(8,y+.2,U+.01,8.4,3.8)}
  else{for(const x of [2,5,8,11,14,17])put(x,back,U,q,S.bookcase,x);rug(8,y,U+.01,6,2.4);put(5.8,y,U,90,S.sofa,tint);put(7.4,y,U,0,S.lowtable);put(9,y,U,-90,S.sofa,tint);put(14,y,U,90,S.study);for(const e of [-.6,.6])for(const k of [-1,1])put(14+e,y+k*.85,U,k>0?0:180,S.chair)}}
}
module.exports={ember,rooms,dummy,stop,lines:{cx,r,E,G,U}}
