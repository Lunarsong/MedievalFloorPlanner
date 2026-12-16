// The Collegium's larger houses: the Residences, the Ember Wing about its duelling ring, and the Archive Wing above
// its reading terraces. Each is drawn about its own origin, its ground at 0.
const P=require('./parts.cjs'),F=require('./flora.cjs'),R=require('./terrain.cjs'),S=require('./furnish.cjs'),B=require('./buildings.cjs'),{theme:T}=require('./materials.cjs')
const {unit,lerp,hash,PI,TAU}=require('./core.cjs'),{sin,cos,abs,max,min,round,hypot,atan2,sqrt}=Math
const D=180/PI,frame='2c6f62',{grounded,rows,wing,skylight,chimney,dormer,pediment,oculus,arcade}=B
// Walks a closed outline, counterclockwise: fn(g, length, i) draws what stands on each edge, looking out along -y.
const around=(b,path,fn)=>path.forEach((p,i)=>{const q=path[(i+1)%path.length],l=hypot(q[0]-p[0],q[1]-p[1]);b.at(p[0],p[1],0,atan2(q[1]-p[1],q[0]-p[0])*D,g=>fn(g,l,i))})
// A lamp on a short post.
const post=(b,x,y,z,o)=>{b.box(x,y,z,.42,.42,1.0,'Ashlar','f3e2bd',{skip:'b'});b.box(x,y,z+1,.54,.54,.12,'Trim',T.trim);P.lamp(b,x,y,z+1.12,.2,o)}

// A house for sixty: a long range between two cross wings, a gabled porch in the middle, rooms under the slates, a
// terrace over a loggia behind, and the lounge at the side (`side` 1 east, -1 west). The four differ by their slates.
// A closed line parted where a door stands in it, [the side, how far along it, half the width]: the courses that stop at its jambs.
function parted(line,gaps){
 const n=line.length,at=(i,d)=>{const p=line[i],q=line[(i+1)%n],l=hypot(q[0]-p[0],q[1]-p[1]);return [p[0]+(q[0]-p[0])*d/l,p[1]+(q[1]-p[1])*d/l]}
 const g=gaps.slice().sort((a,c)=>a[0]-c[0]||a[1]-c[1])
 return g.map(([i,d,r],k)=>{const [j,e,s]=g[(k+1)%g.length],out=[at(i,d+r)];for(let m=(i+1)%n;;m=(m+1)%n){out.push(line[m]);if(m===j)break}out.push(at(j,e-s));return out})
}
function residence(b,tint,seed=1,side=1){
 grounded(b);const H=7.1,RH=4.3,X=13.7,x0=6.9,c=10.3,Y=7,y0=5.2,bay=2.9,yb=6.5
 const line=[[-X,-Y],[-x0,-Y],[-x0,-y0],[-bay,-y0],[-bay,-yb],[bay,-yb],[bay,-y0],[x0,-y0],[x0,-Y],[X,-Y],[X,Y],[x0,Y],[x0,y0],[-x0,y0],[-x0,Y],[-X,Y]]
 const low=[1.0,2.3],high=[4.5,5.7],set=(l,n,w,m=.9)=>Array.from({length:n},(_,i)=>{const x=m+(l-2*m)*(i+.5)/n;return [P.open(x,w,...low),P.open(x,w,...high)]}).flat(),door=P.open(bay,2.0,.3,2.4),back=l=>P.open(l/2,1.6,.3,2.2),pass=P.open(side>0?7.5:6.5,1.5,.3,2.2),lounge=side>0?9:15
 const windows=(i,l)=>i===4?[door,...[.95,l-.95].map(x=>P.open(x,.8,1.2,2.4)),...[-1.6,0,1.6].map(x=>P.open(l/2+x,1.05,...high))]:i===0||i===8||i===10||i===14?[...[1.45,l-1.45].map(x=>P.open(x,1.1,...low)),P.open(l/2,1.45,1.0,2.15),...[1.45,l-1.45].map(x=>P.open(x,1.1,...high)),P.open(l/2,1.45,4.4,5.6)]:l<2?[]:l<5?set(l,2,1.1,.35):set(l,5,1.15).map(k=>k.sill<3&&abs(k.x-l/2)<.1?i===12?back(l):i===lounge?pass:k:k)
 around(b,line,(g,l,i)=>{const q=windows(i,l)
  P.wall(g,0,l,0,3.6,q.filter(k=>k.sill<3),{t:.35,back:true,inner:'Trim',innerTint:'fff1d6'});P.wall(g,0,l,3.6,H,q.filter(k=>k.sill>3),{t:.35,back:true,inner:'Trim',innerTint:'fff1d6'})
  for(const k of q)if(k.sill!==.3)P.window(g,k,{frame,y:.2,mat:'Stained',both:true,across:2,up:1,surround:{w:.2,proud:.08}})
  // What stops a walker: the wall, but for its doors.
  {const d=q.filter(k=>k.sill===.3)[0];if(d){g.solid((d.x-d.w/2)/2,.18,0,d.x-d.w/2,.4,H);g.solid((d.x+d.w/2+l)/2,.18,0,l-d.x-d.w/2,.4,H);g.solid(d.x,.18,d.spring+d.rise,d.w,.4,H-d.spring-d.rise)}else g.solid(l/2,.18,0,l,.4,H)}
  if(i===4){P.surround(g,door,{sill:false,w:.36,proud:.16});P.hung(g,door)}
  if(i===12){P.surround(g,back(l),{sill:false,w:.26,proud:.1});P.hung(g,back(l))}
  P.band(g,[[0,0,3.45],[l,0,3.45]],.12,.24,T.trim,'Trim',false)
  if(l>3&&i!==4)for(const k of i===9||i===15?[.1,.5,.9]:i===12?[.06,.94]:i%8===0?[.5]:[.1])if(hash(seed,i,k)<.72)F.ivy(g,l*k,0,.2,1.5,3.0+3.2*hash(seed,i,k,2),seed*7+i*9+round(k*9),{climb:true})})
 const shut=[...line,line[0]].map(p=>[...p,0]);for(const p of parted(line,[[4,bay,1.36],[12,x0,1.06],[lounge,side>0?7.5:6.5,1.0]]))P.plinth(b,p.map(q=>[...q,0]),.75,.14,'ecd6ac',false);P.crown(b,line.map(p=>[...p,H-.5]),.9)
 for(const s of [-1,1]){for(const [x,sx] of [[s*X,s],[s*x0,-s]])for(const e of [-1,1])P.quoins(b,x,e*Y,.8,H-1.4,sx,e,{thin:.33});P.quoins(b,s*bay,-yb,.8,H-1.4,s,-1,{thin:.33})}
 // The roofs: a cross roof over each wing, and the range between them at the same height.
 const o={cap:'Seam',capTint:tint,curve:.5,over:.55};P.ridge(b,[[-c,0,H+.12],[c,0,H+.12]],y0,RH,'Slate',tint,o)
 for(const s of [-1,1]){P.ridge(b,[[s*c,-Y-.28,H+.12],[s*c,Y+.28,H+.12]],X-c,RH,'Slate',tint,o)
  for(const e of [-1,1])b.at(s*c,e*(Y+.28),0,e<0?0:180,g=>{oculus(g,H+1.65,.62);P.finial(g,0,.1,H+RH+.28,.7)})
  b.at(s*(X-.75),0,H+.75,s*90,g=>dormer(g,1.1,tint,'Slate'));b.at(s*4.75,-y0+.95,H+.55,0,g=>dormer(g,1.1,tint,'Slate'));chimney(b,s*6.6,.9,H+2.9,3.3,1.1);chimney(b,s*c,4.4,H+3.1,2.7,1.0)}
 for(const x of [-4.2,0,4.2])b.at(x,y0-.95,H+.55,180,g=>dormer(g,1.1,tint,'Slate'))
 P.crest(b,[-5.4,0,H+RH+.32],[5.4,0,H+RH+.32],{h:.45,step:.9})
 b.at(0,-yb,0,0,g=>{pediment(g,2*bay,H+.12,2.9,5.6,'Slate',tint)
  g.box(0,-.75,0,4.6,1.6,.3,'Trim','f6e2bd',{skip:'b'});P.stairs(g,0,-2.3,0,3.4,.3,.75)
  for(const s of [-1,1]){P.column(g,s*1.75,-1.05,.3,2.95,.18);P.sconce(g,s*2.05,2.5)}
  g.box(0,-.65,3.25,4.5,1.5,.3,'Trim',T.trim);P.balustrade(g,[-2.15,-1.3,3.55],[2.15,-1.3,3.55],{h:.8,step:.3,pier:4.3,solid:false});for(const s of [-1,1])P.balustrade(g,[s*2.1,-1.2,3.55],[s*2.1,-.05,3.55],{h:.8,step:.3,pier:4,solid:false})})
 // Behind, a loggia on the garden with a terrace over it.
 b.at(4.2,y0+3.1,0,180,g=>arcade(g,8.4,{bay:2.8,h:3.55,depth:3.1,top:'terrace',against:true}));b.box(0,y0+3.75,0,8.6,.8,.12,'Trim','f6e2bd',{skip:'b'})
 b.solid(0,0,0,2*x0,2*y0,.3);for(const s of [-1,1])b.solid(s*c,0,0,2*(X-c),2*Y,.3);b.solid(0,-y0-.6,0,2*bay,1.4,.3);b.solid(0,-yb-.75,0,4.6,1.7,.3);b.solid(0,y0+.4,0,2.6,.9,.3);b.box(0,y0+.4,0,2.4,.85,.3,'Trim','f6e2bd',{skip:'b'})
 // The lounge: tall windows on three sides, a lantern of glass in its roof, and a low passage to the house.
 const lw=5.6,ld=7,lx=side*(X+1.3+lw/2),h=4.3;b.box(side*(X+.65),.5,3.0,1.4,3,.25,'Seam',tint);b.box(side*(X+.65),.5,0,1.5,2.6,.3,'Trim','f6e2bd',{skip:'b'})
 for(const s of [-1,1]){b.box(side*(X+.65),.5+s*1.2,0,1.4,.4,3.0,'Ashlar',T.stone,{skip:'b'});b.solid(side*(X+.65),.5+s*1.2,0,1.4,.4,3)}b.solid(side*(X+.65),.5,0,1.5,2.6,.3);b.solid(side*(X+.65),.5,3,1.4,3,.3);b.face([[X,-.7,2.98],[X,1.7,2.98],[X+1.3,1.7,2.98],[X+1.3,-.7,2.98]].map(p=>[side*p[0],p[1],p[2]]).slice()[side>0?'slice':'reverse'](),'Trim','fff1d6')
 b.at(lx,.5,0,0,g=>{const e=P.rectPath(-lw/2,-ld/2,lw/2,ld/2,0);around(g,e.map(p=>p.slice(0,2)),(k,l,i)=>{const n=l>6?3:2,way=i===(side>0?3:1),q=way?[P.open(l/2,1.7,.3,2.2)]:Array.from({length:n},(_,j)=>P.open(.35+(l-.7)*(j+.5)/n,1.6,.7,2.5))
   P.wall(k,0,l,0,h,q,{t:.3,back:true,inner:'Trim',innerTint:'fff1d6'});if(way)P.surround(k,q[0],{sill:false,w:.2});else for(const w of q)P.window(k,w,{frame,y:.18,mat:'StainedTeal',both:true,across:3,up:2});P.pilaster(k,.2,.1,h-.6,.34,.1);P.pilaster(k,l-.2,.1,h-.6,.34,.1)
   if(way)for(const s of [-1,1])k.solid(l/2+s*(l/4+.45),.15,0,l/2-.9,.35,h);else k.solid(l/2,.15,0,l,.35,h)})
  for(const p of parted(e.map(q=>q.slice(0,2)),[[side>0?3:1,ld/2,1.05]]))P.plinth(g,p.map(q=>[...q,0]),.6,.12,'ecd6ac',false);P.crown(g,e.map(p=>[p[0],p[1],h-.45]),.8);P.hip(g,lw,ld,[[0,0],[1.7,1.25]],'Slate',tint,{over:.45,z:h+.2,trim:'Seam',ridgeTint:tint})
  const z=h+1.45,a=1.45,d=2.15;around(g,[[-a,-d],[a,-d],[a,d],[-a,d]],(k,l)=>{k.box(l/2,0,z,l+.1,.12,.14,'Iron',frame,{skip:'b'});k.face([[0,.0,z+.1],[l,0,z+.1],[l,0,z+.85],[0,0,z+.85]],'GlowTeal','ffffff');for(let j=0;j<=round(l/.7);j++)k.bar([l*j/round(l/.7),-.01,z],[l*j/round(l/.7),-.01,z+.9],.07,.07,'Iron',frame)});P.hip(g,2*a,2*d,[[0,0],[a+.25,1.1]],'Seam',T.lagoon,{over:.25,z:z+.88,trim:'Gold'});P.finial(g,0,0,z+2.0,.55)
  g.solid(0,0,0,lw,ld,.3)})
 grounded(b)
}

// Inside a Residence: a common room two storeys high with its hearth, a stair to the gallery behind, a study and a games
// room in the wings, the lounge under its lantern, and above, two long rooms of beds.
function household(b,tint,seed=1,side=1){
 b.shade=(p,n)=>(n[2]<-.4?.86:1)-.14*Math.exp(-max(0,p[2]-.3)/.8)
 const x0=6.9,X=13.35,Y=6.65,y0=4.85,F0=.3,U=3.6,C=6.68,g0=2.4,wall={t:.35,back:true,inner:'Trim',innerTint:'fff1d6',mat:'Trim',tint:'fff1d6'}
 const flat=(x0,y0,x1,y1,z,mat,t,down)=>{const f=[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]];b.face(down?f.reverse():f,mat,t)},up=(x0,y0,x1,y1)=>b.solid((x0+x1)/2,(y0+y1)/2,U-.25,x1-x0,y1-y0,.25)
 // Floors and ceilings.
 flat(-x0,-y0,x0,y0,F0+.01,'Marble','fff4e0');flat(-2.55,-6.15,2.55,-y0,F0+.011,'Marble','fff4e0');flat(-x0,-y0,x0,y0,C,'Wood','e2bd92',true);flat(-2.55,-6.15,2.55,-y0,C,'Wood','e2bd92',true)
 for(const s of [-1,1]){const a=s>0?x0+.35:-X,c=s>0?X:-x0-.35;flat(a,-Y,c,Y,F0+.01,'Wood','f0cda6');flat(a,-Y,c,Y,U-.25,'Wood','e2bd92',true);flat(a,-Y,c,Y,U,'Wood','f4d4ae');flat(a,-Y,c,Y,C,'Wood','e2bd92',true);up(a,-Y,c,Y)
  for(let i=0;i<6;i++)for(const z of [U-.43,C-.2])b.box((a+c)/2,-5.4+i*2.16,z,c-a,.22,.2,'Wood','b98a5c',{skip:'t'})
  // The wall between the wing and the common room, with a door below and one on the gallery.
  const lo=P.open(y0-3.9,1.5,F0,2.1),hi=P.open(y0+3.6,1.4,U,U+1.75);b.at(s*(x0+(s>0?.35:0)),-y0,0,90,g=>{P.wall(g,-.35,2*y0+.35,F0,U,[lo],wall);P.wall(g,-.35,2*y0+.35,U,C+.35,[hi],wall);for(const k of [lo,hi]){P.surround(g,k,{sill:false,w:.2,proud:.07});g.at(0,.35,0,180,e=>P.surround(e,{...k,x:-k.x},{sill:false,w:.2,proud:.07}))}
   g.solid(y0+.4,.17,F0,2*y0-.8-1.0,.4,U-F0);g.solid(.1,.17,F0,.3,.4,U-F0);g.solid((hi.x-.7)/2,.17,U,hi.x-.7,.4,3.3);g.solid((hi.x+.7+2*y0)/2,.17,U,2*y0-hi.x-.7,.4,3.3)})}
 for(let i=0;i<7;i++)b.box(-5.7+i*1.9,0,C-.28,.26,2*y0,.28,'Wood','b98a5c',{skip:'t'});for(const s of [-1,1])b.box(s*2.725,-5.025,F0,.35,.35,C-F0,'Trim','fff1d6',{skip:'bt',chamfer:0})
 // The gallery and its stair.
 b.box(0,(g0+y0)/2,U-.3,2*x0,y0-g0,.3,'Wood','f0cda6',{skip:'ns'});up(-x0,g0,x0,y0);b.box(0,g0+.1,U-.5,2*x0,.3,.3,'Wood','a87850');P.balustrade(b,[-4.95,g0+.12,U],[x0-.05,g0+.12,U],{h:1.0,step:.3,pier:3});for(const x of [-4.9,-1.6,1.6,4.9])P.column(b,x,g0+.12,F0,U-.5-F0,.16)
 P.stairs(b,-5.95,-2.6,F0,1.75,U-F0,5.0,{under:.35,tint:'f4d4ae',mat:'Wood'});P.balustrade(b,[-5.0,-2.45,F0],[-5.0,2.35,U-.06],{h:1.0,step:.3,pier:2.6,solid:false});for(let i=0;i<5;i++)b.solid(-5.0,-2.1+i,F0+i*.66,.22,1,1.7)
 // The hearth, on the east of the common room, its breast to the ceiling.
 b.at(x0-.75,1.5,0,-90,g=>{const q=P.open(1.5,1.5,F0,F0+.75,{rise:.45});P.wall(g,0,3,F0,C,[q],{t:.6,mat:'Ashlar'});P.surround(g,q,{sill:false,w:.28,proud:.12});for(const [x,a] of [[0,-90],[3,90]])g.at(x,x?0:.75,0,a,e=>P.wall(e,0,.75,F0,C,[]));g.box(1.5,-.1,F0+1.62,2.7,.5,.14,'Trim',T.trim);g.face([[.75,.6,F0],[2.25,.6,F0],[2.25,.6,F0+1.3],[.75,.6,F0+1.3]],'Ashlar','6a5a4c')
  for(let i=0;i<14;i++)g.ball(1.5+.42*sin(i*2.4)*sqrt(i/14),.3+.16*cos(i*2.4),F0+.1+.05*(i%3),.1,i%3?'Ember':'Iron',i%3?'ffffff':'2c2622',6,4);for(const [x,r] of [[1.2,20],[1.8,-25],[1.5,5]])g.at(x,.3,F0+.2,r,e=>e.bar([-.35,0,0],[.35,0,.06],.11,.11,'Wood','6b4a32'))
  g.at(1.5,-.02,0,0,e=>P.banner(e,0,0,C-.9,1.15,2.6,{off:.1,still:true}));for(const x of [.5,2.5])P.lamp(g,x,-.12,F0+1.76,.13,{light:false});g.solid(1.5,.35,0,3,.8,C);g.light(1.5,-1.25,F0+1.0,{range:7,power:.8,color:'ff9a48'})})
 const rug=(x,y,w,d,z=F0)=>{b.box(x,y,z+.012,w,d,.012,'Cloth',tint,{skip:'b'});b.box(x,y,z+.02,w-.3,d-.3,.01,'Cloth','f1e2c0',{skip:'b'});b.box(x,y,z+.028,w-.42,d-.42,.01,'Cloth',tint,{skip:'b'})},put=(x,y,z,a,f,...r)=>b.at(x,y,z,a,g=>f(g,...r))
 rug(3.2,0,4.2,3.6);put(4.2,1.5,F0,-45,S.armchair,tint);put(4.2,-1.5,F0,-135,S.armchair,tint);put(1.9,0,F0,90,S.sofa,tint);put(3.6,0,F0,0,S.lowtable);rug(-1.6,-1.2,3.0,4.6);put(-1.6,-1.2,F0,0,S.roundtable);for(const a of [0,90,180,270])b.at(-1.6,-1.2,F0,a,g=>g.at(0,-.95,0,0,S.chair))
 put(6.1,y0-.22,F0,0,S.bookcase,seed);put(3.6,y0-.22,F0,0,S.bookcase,seed+1);put(-3.6,y0-.22,F0,0,S.bookcase,seed+2);for(const x of [-3.6,3.6])put(x,y0-.22,U,0,S.bookcase,seed+5+x);for(const [x,y] of [[-2.1,-5.65],[2.1,-5.65]])put(x,y,F0,0,S.potplant,1)
 P.hanging(b,0,-1.2,C-.3,1.5,.42,{range:12,power:2.4});for(const x of [-4.9,4.9])b.at(x,g0+.12,0,0,g=>P.sconce(g,0,F0+2.2,{y:-.16}))
 // The study on the west, games and tea on the east.
 for(const y of [-3.6,1.2]){put(-10.2,y,F0,0,S.study);for(const s of [-1,1])for(const e of [-.9,.9])b.at(-10.2+s*1.0,y+e,F0,s*90,S.chair)}for(const [y,i] of [[-5.2,3],[-1.6,4],[2.0,6],[5.0,7]])put(-7.55,y,F0,-90,S.bookcase,seed+i);P.hanging(b,-10.2,-1.2,U-.25,.5,.26,{range:8,power:1.4});put(-10.2,5.2,F0,0,S.globe)
 rug(10.2,-3.4,3.6,3.6);put(10.2,-3.4,F0,0,S.roundtable);for(const a of [45,135,225,315])b.at(10.2,-3.4,F0,a,g=>g.at(0,-1.0,0,0,S.chair));rug(10.2,3.2,4,3.4);put(8.4,3.2,F0,90,S.sofa,tint);put(10.0,3.2,F0,0,S.lowtable);put(11.5,4.3,F0,-60,S.armchair,tint);put(10.2,6.4,F0,0,S.bookcase,seed+9);P.hanging(b,10.2,0,U-.25,.5,.26,{range:8,power:1.4})
 // The lounge.
 const lx=side*17.8,lz=4.25,ring=[[-2.5,-3.2],[2.5,-3.2],[2.5,3.2],[-2.5,3.2]],eye=[[-1.41,-2.11],[1.41,-2.11],[1.41,2.11],[-1.41,2.11]],L=(p,z)=>[lx+p[0],.5+p[1],z]
 for(let i=0;i<4;i++){const j=(i+1)%4;b.face([L(ring[j],lz),L(ring[i],lz),L(eye[i],lz+1.4),L(eye[j],lz+1.4)],'Wood','e2bd92');b.face([L(eye[j],lz+1.4),L(eye[i],lz+1.4),L(eye[i],lz+2.35),L(eye[j],lz+2.35)],'GlowTeal','ffffff')}flat(lx-1.45,-1.65,lx+1.45,2.65,lz+2.34,'Wood','e2bd92',true)
 flat(lx-2.5,-2.7,lx+2.5,3.7,F0+.01,'Marble','fff4e0');flat(side>0?X:-15.35,-.5,side>0?15.35:-X,1.5,F0+.009,'Marble','fff4e0');rug(lx,.5,3.2,4);put(lx+side*1.5,.5,F0,side*-90,S.sofa,tint);put(lx,2.6,F0,180,S.armchair,tint);put(lx,-1.6,F0,0,S.armchair,tint);put(lx,.5,F0,0,S.lowtable);for(const y of [-2.2,3.2])put(lx+side*2,y,F0,0,S.potplant,2);b.light(lx,.5,3.6,{range:8,power:1.3,color:'ffd9a0'})
 // The beds: heads to the outer wall, between its windows, and along the inner one.
 for(const s of [-1,1]){for(const y of [-5.5,-3.3,-1.1,1.1,3.3,5.5])put(s*(X-.05),y,U,-s*90,S.bed,tint);for(const y of [-4.6,-2.4,-.2])put(s*(x0+.42),y,U,s*90,S.bed,tint);b.box(s*10.2,0,U+.012,1.3,11.5,.012,'Cloth',tint,{skip:'b'});P.hanging(b,s*10.2,0,C-.2,.6,.28,{range:10,power:1.5});put(s*(x0+.57),1.6,U,s*90,S.bookcase,seed+12+s)}
}

// Terracotta about a round floor for duels: a horseshoe, open to the Rain Court. Under its inner eaves runs a gallery
// hung with crimson; stone seats step down from it to the ring.
function ember(b){
 grounded(b);const cx=-.5,r=12,E=13,n=12,h=6.3,G=.9,half=PI/n/2,out=[4,-3.4]
 // The horseshoe's line, `s` metres outside its middle: from the north east end round the west to the south east one.
 const bow=s=>[[E,r+s],...Array.from({length:n+1},(_,i)=>{const a=PI/2+PI*i/n,q=i&&i<n?r+s/cos(half):r+s;return [cx+q*cos(a),q*sin(a)]}),[E,-r-s]],M=n+2
 const edges=(s,fn)=>{const p=bow(s);for(let i=0;i<=M-1;i++){const a=p[i+1],c=p[i],l=hypot(a[0]-c[0],a[1]-c[1]);b.at(a[0],a[1],0,atan2(c[1]-a[1],c[0]-a[0])*D,g=>fn(g,l,i))}}
 const south=M-1,mid=.3
 wing(b,bow(mid).map(p=>p),3.7,h,{roof:3.2,tint:T.ember,list:[[1.1,3.5,2.1]],bay:3.8,curve:.4,pil:false,seen:s=>s==='r',
  openings:(s,i,l)=>s==='r'&&i===south?rows(l,[[1.0,3.5,2.5]],4.4):s==='r'&&i===0?rows(l,[[1.0,3.5,2.3]],4.2):s==='start'?[P.open(1.1,1.5,G,3.3,{void:true}),P.open(4.75,3.2,1.0,3.3)]:s==='end'?[P.open(l-4.75,3.2,1.0,3.3),P.open(l-1.1,1.5,G,3.3,{void:true})]:null,
  dress:(g,s,i,l)=>{if(s==='r'&&i===south)for(const x of [.36,.64])P.banner(g,x*l,0,h-.8,1.25,3.9);if(s==='r'){P.pilaster(g,.02,.8,h-1.3,.62,.2);if(i&&i<south&&i%3===1)F.ivy(g,l*.1,0,.2,1.7,4,i*5,{climb:true})}if(s==='r'&&i===south)P.pilaster(g,l-.35,.8,h-1.3,.6,.2);if(s==='end'||s==='start')g.at(s==='start'?1.1:l-1.1,-1.15,0,0,k=>P.stairs(k,0,-.25,0,1.6,G,1.4))}})
 for(const x of [2.85,10.65])b.at(cx+x,-r-out[0]-.06,0,0,g=>pediment(g,4.3,h+.1,2.0,4,'Barrel',T.ember,{finial:true}))
 for(const [x,y] of [[-9.2,7.8],[5,r+.3],[-11.8,-5.2],[6.8,-r-.2]])chimney(b,x,y,h+2.5,2.3,1.15)
 for(const s of [-1,1])b.at(E,s*(r+mid),0,90,g=>{oculus(g,h+1.35,.5);P.finial(g,0,.1,h+3.35,.7)})
 // The gallery: its wall with lit rooms behind, the floor, the ceiling, and columns that carry the eaves.
 edges(-1.4,(g,l,i)=>{const q=i===6||i===7?[P.open(l/2,1.5,G,3.1)]:rows(l,[[G+.8,3.2,1.15]],2.5,.3);P.wall(g,0,l,G,5.5,q,{t:.3});for(const k of q)if(k.sill===G){P.surround(g,k,{sill:false,w:.26});P.door(g,k)}else P.window(g,k,{frame,across:2,up:2});g.solid(l/2,.2,0,l,.4,5.5)})
 const strip=(s,e,z,mat,tint,down)=>{const p=bow(s),q=bow(e);for(let i=0;i<M;i++){const f=[[...q[i],z],[...p[i],z],[...p[i+1],z],[...q[i+1],z]];b.face(down?f.reverse():f,mat,tint)}}
 strip(-1.4,-3.95,G,'Paving','ffeccb');strip(-1.4,-3.2,5.45,'Wood','d9a878',true)
 b.sweep(bow(0).map(p=>[...p,0]),[[-3.95,G],[-3.95,.62],[-4.35,.62],[-4.35,.345],[-4.75,.345],[-4.75,.07],[-5.0,.07]],'Trim','f8e4bd',{open:true})
 edges(-3.4,(g,l,i)=>{
  P.wall(g,-.01,l+.01,4.9,h,[],{t:.4,back:true});g.face([[0,.4,4.9],[l,.4,4.9],[l,0,4.9],[0,0,4.9]],'Trim','e9d3a6');P.crown(g,[[0,0,h-.5],[l,0,h-.5]],.8,{closed:false,step:.6})
  const k=l>4?6:1,w=l/k;g.solid(l/2,.95,0,l,3.0,G);g.solid(l/2,-.9,0,l,.9,.5)
  for(let j=0;j<=k;j++){if(j===k&&i>0)continue;P.column(g,j*w,.2,G,4.0,.21);g.solid(j*w,.2,G,.5,.5,4)
   if(j<k){for(let m=0;m<8;m++){const f=t=>[j*w+w*(.06+.88*t),.1+.12*sin(t*17),4.82-.95*sin(PI*t)**.8],u=f(m/8),v=f((m+1)/8);g.sheet([u,v,[v[0],v[1],4.9],[u[0],u[1],4.9]],'Cloth',m%2?'8e2431':'a52c3a')}
    for(const t of [.06,.94]){g.ball(j*w+w*t,.1,4.72,.1,'Gold','ffffff',8,5);g.bar([j*w+w*t,.1,4.65],[j*w+w*t,.1,4.2],.05,.05,'Cloth','8e2431')}
    if((i+j)%2===0)P.hanging(g,(j+.5)*w,1.2,5.4,.5,.2,{light:(i+j)%4===0,range:8,power:1.0})}}})
 // The ring.
 const floor=bow(-4.7);b.face(floor.map(p=>[...p,.07]),'Paving','ffffff');b.face([[E-.01,-7.3,.06],[E+3,-7.3,.06],[E+3,7.3,.06],[E-.01,7.3,.06]],'Paving','ffffff')
 const C=[1.2,0],z=.22;b.at(...C,.07,0,g=>g.lathe([[6.35,0],[6.35,.10],[6.28,z-.07]],64,'Trim',T.trim));P.disc(b,...C,z,0,6.28,'Paving','ffe3bd',64);P.disc(b,...C,z+.005,5.5,5.9,'Inlay','b5493a',64);P.disc(b,...C,z+.005,5.98,6.08,'Gilt','ffffff',64);P.disc(b,...C,z+.005,2.75,2.95,'Inlay','b5493a',48);P.star(b,...C,z+.009,2.6,{hi:'d98a4a',lo:'a04a34'})
 b.solid(C[0],C[1],0,11.4,11.4,z);for(const s of [-1,1])for(const x of [-2.4,2.4])P.disc(b,C[0]+x*1.75,s*2.2,z+.007,.35,.42,'Gilt','ffffff',24)
 for(const a of [0,55,-55])b.at(cx,0,0,a+90,g=>P.stairs(g,0,r-5.55,.07,2.0,G-.07,1.6));for(const s of [-1,1])b.at(7.5,0,0,s>0?0:180,g=>P.stairs(g,0,r-5.55,.07,2.2,G-.07,1.6))
 // Racks of staves by the ring, fires on stands, and the way out to the court.
 for(const s of [-1,1]){b.at(5.2,s*6.3,.07,s>0?0:180,e=>e.life(g=>{g.box(0,0,0,1.9,.5,.12,'Wood','b98a5c');for(const y of [.35,1.15])g.bar([-.9,0,y],[.9,0,y],.07,.09,'Wood','c99868');for(const x of [-.9,.9])g.bar([x,0,0],[x,0,1.35],.09,.09,'Wood','a87850');for(let i=0;i<6;i++)g.bar([-.7+i*.28,-.14,.1],[-.7+i*.28,.12,2.0+.1*(i%3)],.045,.045,'Wood',i%2?'e8c090':'9a6a48');g.solid(0,0,0,1.9,.6,1.6)}))
  b.at(E+1.9,s*5.2,0,90,g=>R.pier(g,true));P.balustrade(b,[E+1.9,s*6.1,0],[E+1.9,s*8.9,0],{ends:false,step:.4,pier:9})
  for(const x of [-4.6,6.6])b.at(x,s*(x>0?5.2:4.1),.07,0,g=>{g.lathe([[.34,0],[.34,.08],[.12,.2],[.09,.95],[.2,1.02],[.42,1.2],[.46,1.36],[.4,1.36],[.06,1.2]],18,'Brass','ffffff',{crease:40});for(let i=0;i<9;i++){const t=i*2.4,q=.28*sqrt(i/9);g.ball(q*cos(t),q*sin(t),1.3,.09,i%3?'Ember':'Iron',i%3?'ffffff':'2c2622',6,4)}g.solid(0,0,0,.7,.7,1.4)})}
 b.light(C[0],0,4.2,{range:13,power:1.2,color:'ffb070'})
}

// Books under slate. A tall range with a great window to the south, a lower wing to the north, a lodge; between them
// terraces climb from the Rain Court, and a stair goes on up to the tower where the skywalk from the Meridian comes in.
const SKY=5.6,TOWER=-9.2
function archive(b){
 grounded(b);const h=8.8,G=2.25,tint=T.archive
 // The long range is the library (`library`): its floor is the highest terrace's, its gallery stands behind the band.
 wing(b,[[9.5,-13],[9.5,15.4]],5,h,{roof:4.9,mat:'Slate',tint,list:[[3.1,4.5,1.7],[6.9,7.6,1.3]],bay:3.5,band:5.95,skin:{back:true,inner:'Trim',innerTint:'fff1d6'},glaze:{mat:'Stained',both:true,y:.2,across:3,up:2},
  openings:(s,i,l)=>s==='start'?[P.open(l/2,5.6,2.75,5.1,{n:24})]:s==='l'?[...[9.9,14.2,18.5].map(x=>P.open(x,1.3,6.9,7.6)),P.open(9.9,2.2,3.2,4.5),P.open(14.2,2.0,G,4.4,{door:'hung'}),P.open(18.5,2.2,3.2,4.5)]:null,
  dress:(g,s,i,l)=>{if(s==='start'){P.voussoirs(g,P.open(l/2,6.3,0,5.1),{w:.42,count:19});for(const x of [.95,l-.95])P.banner(g,x,0,h-1.2,1.0,3.6)}if(s!=='l')P.band(g,[[0,0,G-.35],[l,0,G-.35]],.12,.22,T.trim,'Trim',false);if(s==='r')for(const k of [.2,.55,.9])F.ivy(g,l*k,0,.2,1.8,4.8,i*5+round(k*9),{climb:true});if(s==='l')for(const x of [12.05,16.35])P.pilaster(g,x,G,h-G-.6,.6,.16)}})
 for(const s of [-1,1]){skylight(b,[9.5,-11.6],[9.5,-3.4],5,h,4.9,s);skylight(b,[9.5,-2.2],[9.5,6],5,h,4.9,s)}
 b.at(9.5,-13.06,0,0,g=>{oculus(g,h+1.9,.8);P.finial(g,0,0,h+5.15,1.0)});P.finial(b,9.5,15.4,h+5.15,1.0);chimney(b,12.4,11,h+2.1,4.3,1.35);P.crest(b,[9.5,-12,h+5.12],[9.5,14.4,h+5.12],{h:.5,step:1.1})
 // The north wing, and the lodge to the south.
 const lit={mat:'Slate',tint,curve:.4}
 wing(b,[[5,11.5],[-8,11.5]],4,6.2,{...lit,roof:3.5,list:[[1.1,2.9,1.5],[4.0,4.9,1.3]],bay:3.1,band:3.6,ends:false,openings:(s,i,l)=>s==='l'?[P.open(7,1.2,4.3,5.0),P.open(10.4,1.6,G+.8,4.2)]:null})
 wing(b,[[5,-9.3],[-9,-9.3]],3.7,4.7,{...lit,roof:3.1,list:[[.9,2.4,1.7]],bay:3.2,openings:(s,i,l)=>s==='end'?[P.open(l/2,3.4,.7,2.3)]:s==='start'?[]:null})
 b.at(-9.06,-9.3,0,-90,g=>{oculus(g,5.95,.5);P.finial(g,0,0,7.9,.7)});for(const x of [-5.6,-1.6])for(const s of [0,180])b.at(x,-9.3+(s?2.75:-2.75),5.25,s,g=>dormer(g,1.1,tint,'Slate'));chimney(b,1.6,-9.0,6.6,2.6,1.1)
 b.solid(9.5,1.2,0,10,28.4,G)
 // The tower. Its upper room is a way through, from the skywalk to the balcony.
 const x0=TOWER-3,x1=TOWER+3,ys=7.2,yn=15.8,H=10.4,pass=P.open(3,2.3,SKY,SKY+1.9)
 around(b,[[x0,ys],[x1,ys],[x1,yn],[x0,yn]],(g,l,i)=>{
  const lo=i===1?[]:i===0?[P.open(l/2,1.8,0,2.2)]:rows(l,[[1.1,2.9,1.5]],3.4,.5),hi=i%2?rows(l,[[SKY+1.1,8.2,1.3]],2.7,.6):[pass];P.wall(g,0,l,0,SKY-.2,lo,{t:.4});P.wall(g,0,l,SKY-.2,H,hi,{t:.45,back:true})
  for(const k of lo)if(k.sill)P.window(g,k,{frame});else{P.surround(g,k,{sill:false,w:.3});P.door(g,k)}
  for(const k of hi)if(i%2){P.window(g,k,{frame,mat:'Stained',both:true,y:.2})}else{P.surround(g,k,{sill:false,w:.34,proud:.14});g.at(0,.45,0,180,e=>P.surround(e,{...k,x:-k.x},{sill:false,w:.24,proud:.08}));for(const s of [-1,1])P.sconce(g,k.x+s*1.75,SKY+2.0)}
  P.plinth(g,[[0,0,0],[l,0,0]],.8,.14,'ecd6ac',false)
  if(i%2)g.solid(l/2,.2,0,l,.5,H);else for(const s of [-1,1])g.solid(l/2+s*(l/4+.6),.2,SKY,l/2-1.2,.5,H-SKY)})
 const box=P.rectPath(x0,ys,x1,yn,0);P.band(b,box.map(p=>[p[0],p[1],SKY-.45]),.16,.36);P.crown(b,box.map(p=>[p[0],p[1],H-.5]),1.0);for(const [x,sx] of [[x0,-1],[x1,1]])for(const [y,sy] of [[ys,-1],[yn,1]])P.quoins(b,x,y,.8,H-1.5,sx,sy)
 b.face([[x0,ys,SKY+.01],[x1,ys,SKY+.01],[x1,yn,SKY+.01],[x0,yn,SKY+.01]],'Paving','ffffff');b.face([[x0,yn,H-.6],[x1,yn,H-.6],[x1,ys,H-.6],[x0,ys,H-.6]],'Wood','d9a878');P.hanging(b,TOWER,(ys+yn)/2,H-.6,.7,.3,{range:9,power:1.6});b.solid(TOWER,(ys+yn)/2,0,6,yn-ys,SKY)
 b.at(TOWER,(ys+yn)/2,0,0,g=>{P.hip(g,6,yn-ys,[[0,0],[1.1,.75],[3.55,4.5]],'Slate',tint,{over:.55,z:H+.3,trim:'Seam',ridgeTint:tint});for(const s of [-1,1])P.finial(g,0,s*1.3,H+4.95,.9)})
 // The balcony on its two arches, and the stair down to the highest terrace.
 const yb=5.0,A=[P.open(1.6,2.1,0,3.2),P.open(4.4,2.1,0,3.2)]
 b.at(x0,yb,0,0,g=>{P.wall(g,0,6,0,SKY,A,{t:.4,back:true});for(const k of A)P.surround(g,k,{sill:false,w:.24,feet:false});P.crown(g,[[0,0,SKY-.45],[6,0,SKY-.45]],.7,{closed:false})});b.at(x0,ys,0,-90,g=>{const k=P.open(1.1,1.4,0,3.2);P.wall(g,0,ys-yb,0,SKY,[k],{t:.4,back:true});P.crown(g,[[0,0,SKY-.45],[ys-yb,0,SKY-.45]],.7,{closed:false})})
 b.face([[x0,yb,SKY+.012],[x1,yb,SKY+.012],[x1,ys,SKY+.012],[x0,ys,SKY+.012]],'Paving','ffffff');b.face([[x0,ys,SKY-.5],[x1,ys,SKY-.5],[x1,yb,SKY-.5],[x0,yb,SKY-.5]],'Ashlar','e8d6b2');b.solid(TOWER,(yb+ys)/2,SKY-.5,6,ys-yb,.5);for(const x of [x0+.3,TOWER,x1-.3])b.solid(x,yb+.2,0,.7,.5,SKY-.5)
 P.balustrade(b,[x0+.15,yb+.15,SKY],[x1,yb+.15,SKY],{step:.34,pier:3});P.balustrade(b,[x0+.15,yb+.3,SKY],[x0+.15,ys,SKY],{step:.34,pier:3})
 b.at(0,6.1,G,90,g=>P.stairs(g,0,0,0,2.2,SKY-G,-x1,{under:G}));P.balustrade(b,[-.1,yb+.13,G],[x1,yb+.13,SKY],{step:.34,pier:3.1});post(b,.25,yb+.15,G,{light:true,range:7,power:1})
 // The terraces.
 const T0=[-9,-4.5,0,4.5],y0=-5.6
 for(let i=0;i<3;i++){const a=T0[i],c=T0[i+1],z=.75*(i+1),top=i===2?7.5:yb,ym=(y0+top)/2
  b.box((a+c)/2,ym,0,c-a,top-y0,z,'Ashlar','f8e6c2',{skip:'b'});b.box(a+.14,ym,z-.16,.5,top-y0,.18,'Trim',T.trim,{skip:'b'});b.face([[a+.36,y0,z+.012],[c,y0,z+.012],[c,top,z+.012],[a+.36,top,z+.012]],'Paving','ffffff');b.solid((a+c)/2,ym,0,c-a,top-y0,z)
  b.at(a-1.35,-.3,z-.75,-90,g=>P.stairs(g,0,0,0,3.2,.75,1.35));for(const s of [-1,1]){b.box(a-.68,-.3+s*1.78,z-.75,1.36,.36,.95,'Trim','f3deb6',{skip:'b'});post(b,a+.2,-.3+s*1.78,z,{light:i!==1,range:7,power:.9});b.solid(a-.68,-.3+s*1.78,z-.75,1.36,.36,1)}
  for(const [u,v,k] of [[y0+.2,-2.5,1],[1.9,top-.3-(i===2?2.6:0),2]]){b.box(a+.62,(u+v)/2,z,.72,v-u,.42,'Trim','f3deb6',{skip:'b'});b.box(a+.62,(u+v)/2,z+.40,.56,v-u-.16,.04,'Foliage','3d2a1a',{skip:'b'});for(let m=0,q=round((v-u)/.55);m<q;m++){const y=u+.3+(v-u-.6)*m/max(1,q-1);m%3===1?F.blooms(b,a+.55,y,z+.42,.42,i*31+m+k*7,['b88cf0','f2a3cf','9db4ff'][(m+i)%3]):F.clump(b,a+.6,y,z+.58,[.34,.36,.28],9,i*17+m+k*40,{size:.42,up:.7,least:-.2,tint:'dcecb0'})}b.solid(a+.62,(u+v)/2,z,.72,v-u,.7)}
  for(const y of [-3.9,i===2?4.6:3.2])b.at((a+c)/2+.65,y,z+.012,90,g=>S.desk(g,i*2+round(y)))}
 // The forecourt, with a low rail toward the Rain Court.
 for(const [u,v] of [[-5.2,-2.4],[1.8,4.6]])P.balustrade(b,[-13.4,u,0],[-13.4,v,0],{step:.4,pier:2.8});for(const y of [-2.1,1.5])post(b,-13.4,y,0,{light:false});for(const y of [-4.3,3.4])b.at(-11.3,y,0,0,g=>{P.pot(g,0,0,0,1.3);F.cypress(g,3+round(y),3.2);g.solid(0,0,0,1,1,2)})
}
// The library in the Archive's long range: a nave under an open roof, stacks and nooks below two galleries, and more books
// above. `lib` holds its measures: the floor, the gallery, the gallery's edge from the middle, and where it begins and ends.
const lib={x:9.5,G:2.25,U:6.1,e:2.35,w:4.6,y0:-12.6,y1:15,s:-5.8,n:12.5,bays:Array.from({length:9},(_,i)=>-12.1+3.325*i)}
function library(b){
 const {x:X,G,U,e,w,y0,y1,s:ys,n:yn,bays}=lib,tint=T.archive,flat=(x0,y0,x1,y1,z,mat,t,down)=>{const f=[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]];b.face(down?f.reverse():f,mat,t)},put=(x,y,z,a,f,...r)=>b.at(x,y,z,a,g=>f(g,...r))
 b.shade=(p,n)=>(n[2]<-.4?.86:1)-.12*Math.exp(-max(0,p[2]-G)/.7)
 flat(X-w,y0,X+w,y1,G+.01,'Marble','fff4e0')
 // A long carpet, and a compass where the door's way crosses the nave.
 const rug=(x,y,w,d,z=G,c='2f5f9e')=>{b.box(x,y,z+.014,w,d,.012,'Cloth',c,{skip:'b'});b.box(x,y,z+.022,w-.22,d-.22,.01,'Cloth','e8c878',{skip:'b'});b.box(x,y,z+.030,w-.32,d-.32,.01,'Cloth',c,{skip:'b'})}
 rug(X,-3.1,2.9,5.4);rug(X,7.0,2.9,8.2);P.disc(b,X,1.2,G+.018,1.52,1.64,'Gilt','ffffff',48);P.star(b,X,1.2,G+.02,1.42,{hi:'3f78b8',lo:'24508c'})
 // The galleries along both sides and across the north end.
 const deck=(x0,a,x1,c)=>{flat(x0,a,x1,c,U+.01,'Wood','f0cda6');flat(x0,a,x1,c,U-.25,'Wood','e2bd92',true);b.solid((x0+x1)/2,(a+c)/2,U-.25,x1-x0,c-a,.25)}
 for(const s of [-1,1])deck(s>0?X+e:X-w,ys,s>0?X+w:X-e,y1);deck(X-e,yn,X+e,y1)
 const edge=(p,q)=>{const m=[(p[0]+q[0])/2,(p[1]+q[1])/2],v=p[0]===q[0];b.box(...m,U-.42,v?.3:abs(q[0]-p[0])+.3,v?abs(q[1]-p[1])+.3:.3,.46,'Trim',T.trim,{chamfer:.03});b.box(...m,U-.30,v?.34:abs(q[0]-p[0])+.34,v?abs(q[1]-p[1])+.34:.34,.06,'Gold','ffffff',{chamfer:.01});P.balustrade(b,[...p,U+.04],[...q,U+.04],{h:.78,step:.3,pier:3.325})}
 for(const s of [-1,1]){edge([X+s*e,ys+.02],[X+s*e,yn]);b.box(X+s*(e+w)/2,ys+.05,U-.42,w-e,.2,.42,'Trim',T.trim);const i=X+s*(e+.02),o=X+s*(w-1.62);P.balustrade(b,[min(i,o),ys+.1,U+.04],[max(i,o),ys+.1,U+.04],{h:.78,step:.3,pier:3})}edge([X-e,yn],[X+e,yn])
 for(const s of [-1,1])for(const y of [ys+.15,...bays.slice(2,7).map(y=>y+1.6625),yn])P.column(b,X+s*e,y,G,U-.42-G,.17);for(const s of [-1,1])for(const y of bays.slice(2,8))b.box(X+s*(e+w)/2,y+1.6625,U-.45,w-e,.2,.2,'Wood','b98a5c',{skip:'t'})
 // A stair on either side of the great window.
 for(const s of [-1,1]){const x=X+s*(w-.82),x1=X+s*(w-1.62),run=5.6,a=ys-run;P.stairs(b,x,a,G,1.5,U-G,run,{under:.3,tint:'f4d4ae',mat:'Wood',side:'Wood',sideTint:'c99a6c'});P.balustrade(b,[x1,a+.15,G],[x1,ys-.05,U-.05],{h:.78,step:.3,pier:2.7,solid:false});for(let i=0;i<7;i++)b.solid(x1,a+.4+i*.8,G+i*.55,.2,.82,1.35);P.lamp(b,x1,a-.02,G+1.02,.16,{light:false});b.box(x1,a-.02,G,.3,.3,1.02,'Trim',T.trim,{skip:'b',chamfer:.03})}
 // The open roof: boards between the rafters, glass where the skylights are, and arches of green iron that end in gilt rings.
 const zw=8.45,k=.98,xc=1.0,zc=zw+(w-xc)*k,S0=u=>zw+(w-u)*k
 for(const s of [-1,1]){const q=[[X+s*w,y0,zw],[X+s*w,y1,zw],[X+s*xc,y1,zc],[X+s*xc,y0,zc]];b.face(s>0?q.slice().reverse():q,'Wood','e8c398')
  for(const [a,c] of [[-11.4,-3.6],[-2.0,5.8]]){const n=5;for(let i=0;i<n;i++){const u=lerp(a,c,i/n)+.07,v=lerp(a,c,(i+1)/n)-.07,f=[[X+s*3.5,u,S0(3.5)-.05],[X+s*3.5,v,S0(3.5)-.05],[X+s*1.3,v,S0(1.3)-.05],[X+s*1.3,u,S0(1.3)-.05]];b.face(s>0?f.slice().reverse():f,'GlowTeal','ffffff')}
   for(let i=0;i<=n;i++){const y=lerp(a,c,i/n);b.bar([X+s*3.55,y,S0(3.55)-.06],[X+s*1.25,y,S0(1.25)-.06],.14,.12,'Iron',frame)}for(const u of [1.25,2.4,3.55])b.bar([X+s*u,a,S0(u)-.06],[X+s*u,c,S0(u)-.06],.12,.12,'Iron',frame)}
  // The wall's head, and its gable over the windows of the ends.
  b.box(X+s*(w-.12),(y0+y1)/2,zw-.22,.24,y1-y0,.3,'Trim',T.trim,{skip:'ns'})}
 flat(X-xc,y0,X+xc,y1,zc,'Wood','e8c398',true)
 for(const [y,d] of [[y0,1],[y1,-1]]){const f=[[X-w,y,zw-.2],[X+w,y,zw-.2],[X+w,y,zw],[X+xc,y,zc],[X-xc,y,zc],[X-w,y,zw]].map(p=>[p[0],p[1]+d*.015,p[2]]);b.face(d>0?f.slice().reverse():f,'Trim','fff1d6')}
 for(const y of bays.slice(1,8)){for(const s of [-1,1]){b.bar([X+s*(w-.05),y,zw-.12],[X+s*xc,y,zc-.12],.24,.26,'Wood','a87850');b.hoop([X+s*2.55,y,S0(2.55)-.98],.30,.045,[1,0,0],[0,0,1],'Gold','ffffff',24,6)
   F.tube(b,Array.from({length:9},(_,i)=>{const a=PI/2*i/8;return [X+s*(w-.1)*cos(a),y,7.1+4.2*sin(a)]}),Array(9).fill(.075),8,frame,'Iron');b.box(X+s*(w-.12),y,6.85,.26,.34,.34,'Trim',T.trim,{chamfer:.04})}
  b.box(X,y,zc-.26,2*xc+.2,.24,.26,'Wood','a87850',{skip:'t'});b.ball(X,y,11.24,.13,'Gold','ffffff',12,8)}
 // Lamps over the nave and below the galleries.
 for(const y of [-5.45,-2.125,4.525,11.175])P.hanging(b,X,y,11.2,3.6,.34,{range:12,power:.9});for(const s of [-1,1])for(const y of [-.46,6.19,12.6])P.hanging(b,X+s*(e+w)/2,y,U-.25,.7,.17,{range:6,power:.5,light:!(s<0&&y<0)})
 // The great orrery over the crossing, and the books that go round it by themselves.
 b.bar([X,1.2,zc],[X,1.2,9.2],.05,.05,'Brass','ffffff');P.armillary(b,X,1.2,8.1,1.15)
 for(let i=0;i<30;i++){const a=i*2.399963,r=1.75+.75*hash(i,3),z=6.6+3.3*hash(i,7),t=hash(i,11);b.at(X+r*cos(a),1.2+r*sin(a),z,a*D+90+40*(t-.5),g=>g.life(q=>S.openbook(q,i,.35*(t-.3))))}
 // Tables down the nave, each with six chairs; the keeper's counter at the north.
 for(const y of [-4.4,-1.85,4.5,7.1,9.7]){put(X,y,G,0,S.study);for(const s of [-1,1])for(const d of [-.62,0,.62])b.at(X+s*.66,y+d,G,s*90,S.chair)}
 put(X,13.2,G,180,S.counter);put(X,14.75,G,0,S.bookcase,71);for(const s of [-1,1]){put(X+s*1.55,14.75,G,0,S.bookcase,73+s);put(X+s*1.9,12.0,G,0,S.potplant,1)}put(X-1.2,-11.2,G,0,S.globe);put(X+1.2,-11.2,G,0,S.potplant,2);put(X,-9.9,G,90+90,S.sofa,tint);put(X,-8.9,G,90,S.lowtable);for(const s of [-1,1])put(X+s*1.05,-8.4,G,s*-60,S.armchair,tint)
 // Nooks by the windows of the east.
 for(const y of [-3.79,2.86,9.5]){put(X+w-.75,y+.55,G,-35,S.armchair,tint);put(X+w-.75,y-.55,G,-145,S.armchair,'c8913a');put(X+w-1.35,y,G,90,S.lowtable)}for(const y of [-.46,6.19])put(X+w-1.1,y,G,90,S.desk,round(y)+4);for(const y of [-3.1,5.5])put(X-w+1.1,y,G,90,S.desk,round(y)+5)
 // On the galleries: an armchair in the light, here and there a globe.
 for(const [s,y] of [[1,-3.79],[1,6.19],[-1,-3.1],[-1,9.5]])put(X+s*(w-.62),y,U,-s*90,S.armchair,y>0?tint:'c8913a');put(X,14.2,U,0,S.globe);for(const s of [-1,1])P.banner(b,X+s*(w-.95),y0+.02,8.3,.9,2.6,{off:.12,still:true})
}
module.exports={residence,household,ember,archive,library,lib,SKY,TOWER,around,post}
