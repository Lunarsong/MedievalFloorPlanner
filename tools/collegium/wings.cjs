// The Residences of the Collegium, and their rooms. Each is drawn about its own origin, its ground at 0.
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

module.exports={residence,household,around,post}
