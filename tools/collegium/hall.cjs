// The Great Hall: one room, two uses. Its middle is the origin, its front looks south.
// Outside: seven bays, a seamed copper roof, a grand portal. Inside: a bowed roof of painted
// trusses over the nave, an arcade with a gallery on the west, tall lights on the east, a dais
// before the north window and the kitchen behind its arch.
const P=require('./parts.cjs'),{theme:T}=require('./materials.cjs')
const {lerp,hash,PI}=require('./core.cjs')
const {sin,cos,abs,sqrt,asin,max,min}=Math
const X=15,Y=14,EAVE=11.6,THICK=.6
const NAVE=11,SPRING=8.5,CROWN=12.4,DAIS=1
const R=(NAVE*NAVE+(CROWN-SPRING)**2)/(2*(CROWN-SPRING)),CZ=CROWN-R,SPAN=asin(NAVE/R)
const vault=t=>[R*sin(t),CZ+R*cos(t)]       // t from -SPAN to SPAN
const bays=[-12.6,-8.9,-5.2,5.2,8.9,12.6]
const frame='2c6f62'
function ground(b){b.shade=(p,n)=>1-.20*Math.exp(-Math.max(0,p[2])/1.1)-.10*Math.exp(-abs(p[2]-EAVE+.2)/.5)*(abs(n[2])<.5?1:0)}

function shell(b){
 ground(b)
 const base=P.rectPath(-X,-Y,X,Y,0)
 // South front.
 const lower=bays.map(x=>P.open(x,2.4,.95,2.95)),upper=bays.map(x=>P.open(x,2.7,5.2,8.1))
 const gate=P.open(0,4.0,0,2.5),great=P.open(0,5.6,5.9,7.5)
 b.at(0,-Y,0,0,g=>{
  P.wall(g,-X,X,0,4.75,[...lower,gate].map(q=>q),{t:THICK,back:true,inner:'Ashlar'})
  P.wall(g,-X,X,4.75,EAVE,[...upper,great],{t:THICK,back:true,inner:'Ashlar'})
  for(const q of lower)P.window(g,q,{mat:'Stained',both:true,frame})
  for(const q of upper)P.window(g,q,{mat:'Stained',both:true,frame,surround:{w:.22,proud:.13}})
  P.surround(g,gate,{w:.21,proud:.10,sill:false,key:false});P.surround(g,great,{w:.5,proud:.2,sill:true});P.glaze(g,great,{mat:'Stained',both:true,frame,across:6,up:1})
  // The gate: two glazed leaves that fill the arch, folded back flat on the inner wall, between the gate and the windows.
  P.hung(g,gate,{y:THICK+.09,turn:177,wood:false,tint:frame,open:true})
  // The porch: coupled columns, a raised arch and the gilt compass.
  for(const s of [-1,1]){
   for(const x of [3.15,4.05])P.column(g,s*x,-.95,0,4.75,.30,{gilt:true})
   g.box(s*3.6,-.95,0,2.1,1.5,.42,'Trim',T.trim,{skip:'b'})
   g.box(s*3.6,-.52,5.6,1.7,1.0,6.0,'Ashlar',T.stone,{skip:'bn'});g.box(s*3.6,-.62,11.6,2.0,1.4,.42,'Trim',T.trim)
   g.at(s*3.6,-.62,12.0,0,e=>{e.lathe([[.62,0],[.66,.2],[.42,.34],[.40,1.0],[.58,1.12],[.62,1.3],[.2,1.5]],12,'Trim',T.trim,{crease:50});P.finial(e,0,0,1.45,.85)})
   P.banner(g,s*3.6,-1.02,10.9,1.35,4.7);g.solid(s*3.6,-.95,0,2.1,1.4,5)
  }
  g.box(0,-.80,4.72,9.3,1.75,.62,'Trim',T.trim,{skip:'n'});g.box(0,-.88,5.30,9.6,1.95,.30,'Trim','fff6e2',{skip:'n'})
  // Arched gable over the great light, standing above the eaves.
  const n=20,ro=3.75,zc=9.35,pt=(r,i)=>[r*cos(PI*i/n),zc+r*sin(PI*i/n)]
  for(let i=0;i<n;i++){
   const A=pt(ro,i),B=pt(ro,i+1),y=-.45
   g.face([[A[0],y,A[1]],[B[0],y,B[1]],[B[0],y,Math.max(zc,1)],[A[0],y,zc]],'Ashlar',T.stone)
   g.face([[A[0],1.2,A[1]],[B[0],1.2,B[1]],[B[0],y,B[1]],[A[0],y,A[1]]],'Seam',T.copper)
   g.face([[A[0],1.2,zc],[B[0],1.2,zc],[B[0],1.2,B[1]],[A[0],1.2,A[1]]],'Ashlar',T.stone)
  }
  // Spandrels between the great light and the gable.
  const q=P.open(0,5.6,5.9,7.5,{n:20})
  P.wall(g,-3.75,3.75,5.6,zc,[q],{y:-.45,t:.46});
  P.surround(g,q,{y:-.45,w:.42,proud:.16,sill:false});P.voussoirs(g,{...q,w:6.5,rise:3.25},{y:-.45,w:.42,count:19,proud:.10})
  g.sweep(Array.from({length:n+1},(_,i)=>{const [x,z]=pt(ro,i);return [x,-.45,z]}),[[-.30,0],[.10,0],[.22,.16],[.22,.40],[.0,.46],[-.16,.30],[-.30,.22]],'Trim',T.trim,{up:[0,-1,0]})
  P.finial(g,0,-.35,zc+ro+.2,1.25)
  const c=[0,-.62,8.35]
  g.hoop(c,1.95,.085,[1,0,0],[0,0,1],'Gold','ffffff',48,8);g.hoop(c,1.45,.045,[1,0,0],[0,0,1],'Gold','ffffff',40,6);g.hoop(c,.42,.06,[1,0,0],[0,0,1],'Gold','ffffff',24,6)
  for(let i=0;i<16;i++){const a=i*PI/8,k=i%4?i%2?1.45:1.9:2.35,w=i%4?.10:.2,e=PI/16,f=(r,t)=>[c[0]+r*cos(t),c[1]-.02-i*.004,c[2]+r*sin(t)];g.face([f(.3,a-.45),f(k,a),f(.12,a+PI)],'Gold','e9b25a');g.face([f(.12,a+PI),f(k,a),f(.3,a+.45)],'Gold','ffe0a0')}
  // Order of pilasters between the bays.
  for(const x of [-14.62,-10.75,-7.05,7.05,10.75,14.62]){P.pilaster(g,x,.9,10.4,.62,.22,{gilt:true})}
  for(const x of [-10.75,-7.05,7.05,10.75])P.sconce(g,x,3.1,{y:-.22})
  P.band(g,[[-X,0,4.6],[-4.7,0,4.6]],.16,.3,T.trim,'Trim',false);P.band(g,[[4.7,0,4.6],[X,0,4.6]],.16,.3,T.trim,'Trim',false)
 })
 for(const p of [[[2.3,-Y,0],[X,-Y,0],[X,Y,0],[14.4,Y,0]],[[11.4,Y,0],[-X,Y,0],[-X,1.4,0]],[[-X,-Y,0],[-2.3,-Y,0]]])P.plinth(b,p,.9,.16,'ecd6ac',false)
 // East: giant lights. West: plain above, the kitchen's arch and the arcade's doors below.
 const tall=[-11.2,-6.7,-2.2,2.3,6.8,11.3].map(v=>P.open(v,2.9,1.5,7.4))
 const side=P.open(-13,1.0,0,2.2)
 b.at(X,0,0,90,g=>{
  P.wall(g,-Y,Y,0,EAVE,tall,{t:THICK,back:true,inner:'Ashlar'})
  for(const q of tall)P.window(g,q,{mat:'StainedTeal',both:true,frame,across:3,up:5,surround:{w:.32,proud:.13}})
  for(const v of [-13.4,-8.95,-4.45,.05,4.55,9.05,13.4])P.pilaster(g,v,.9,10.4,.62,.22,{gilt:true})
 })
 const west=[-11.3,-6.8,-2.3,2.2,6.7].map(v=>P.open(v,2.2,6.1,8.2)),cook=P.open(8.6,6.6,0,2.6,{rise:2.6}),store=P.open(1.5,1.5,0,2.3)
 b.at(-X,0,0,-90,g=>{
  P.wall(g,-Y,Y,0,5.4,[cook,store],{t:THICK,back:true,inner:'Ashlar'})
  P.wall(g,-Y,Y,5.4,EAVE,west.concat(P.open(11.2,2.2,6.1,8.2)),{t:THICK,back:true,inner:'Ashlar'})
  for(const q of west.concat(P.open(11.2,2.2,6.1,8.2)))P.window(g,q,{mat:'Stained',both:true,frame})
  for(const v of [-13.4,-9.05,-4.55,-.05,4.45,8.95,13.4])P.pilaster(g,v,5.5,5.8,.62,.22)
 })
 // North: the window that the dais stands before.
 const north=P.open(0,8.4,2.7,5.7,{n:26}),doorE=P.open(-12.9,2.2,0,2.6)
 b.at(0,Y,0,180,g=>{
  const small=[-8.6,8.6].map(x=>P.open(x,2,6.1,8.2))
  P.wall(g,-X,X,0,EAVE,[north,...small,doorE],{t:THICK,back:true,inner:'Ashlar'})
  P.surround(g,north,{w:.55,proud:.2});P.voussoirs(g,{...north,w:9.5,rise:4.75},{w:.4,count:23})
  P.glaze(g,north,{mat:'Glass',both:true,frame:'b98a3a',across:8,up:3,bar:.07});for(const q of small)P.window(g,q,{mat:'Stained',both:true,frame})
  P.surround(g,doorE,{sill:false});P.hung(g,doorE,{y:.3,turn:95,wood:false,tint:frame,open:true})
  for(const x of [-14.62,-10.6,-6.4,6.4,10.6,14.62])P.pilaster(g,x,.9,10.4,.62,.22,{gilt:true})
 })
 P.crown(b,P.rectPath(-X,-Y,X,Y,EAVE-.55),1.15,{step:.62})
 // Floor, walls for the walker.
 b.face([[-X,-Y,.03],[X,-Y,.03],[X,Y,.03],[-X,Y,.03]],'Marble','ffffff')
 b.solid(-8.5,-Y+.3,0,13,.8,EAVE);b.solid(8.5,-Y+.3,0,13,.8,EAVE);b.solid(0,-Y+.3,5.4,6,.8,5)
 b.solid(X-.3,0,0,.8,28,EAVE);b.solid(-X+.3,-13,0,.8,2,EAVE);b.solid(-X+.3,-3.6,0,.8,2.7,5.4);b.solid(-X+.3,6.4,0,.8,15.3,5.4)
 b.solid(-1.75,Y-.3,0,26.5,.8,EAVE);b.solid(14.5,Y-.3,0,1.2,.8,EAVE)
}
function roof(b){
 const z=EAVE+.42
 // A swept hip: steep at the foot, easy above, its ends steeper, so that the ridge is long.
 P.hip(b,2*X,2*Y,[[0,0],[1.3,1.15],[3.2,2.15],[6.2,3.2],[10,4.1],[14.75,4.8]],'Seam',T.copper,{over:.75,z,ribs:.78,ends:.52,curve:true})
 const t=z+4.8,w=X+.75-14.75*.52
 for(const k of [-1,-.5,0,.5,1])P.finial(b,k*w,0,t+.05,k?1:1.5)
 for(const s of [-1,1]){for(const e of [-1,1])P.finial(b,s*(X+.35),e*(Y+.35),z+.1,.95);for(const x of [-7.05,7.05])P.finial(b,x,s*(Y+.55),z+.1,.7)}
 // Gilt work stands along the ridge and between the finials.
 P.crest(b,[-w,0,t+.06],[w,0,t+.06],{h:.7,step:.62})
}
function inside(b){
 b.shade=(p,n)=>(n[2]<-.4?.86:1)-.16*Math.exp(-Math.max(0,p[2])/1.0)
 // The nave's arcades, in bays of 4.5 m on either side, so that a pier stands under every truss: giant order on the
 // east, two storeys with a gallery on the west. Both stay under the springing of the vault.
 const inY=Y-THICK,gal=4.9,ends=13.1,piers=[-8.95,-4.45,.05,4.55,9.05]
 const lows=[-2.2,2.3,6.8,11.2].map(v=>P.open(v,2.7,.0,2.35)),ups=[-11.2,-6.7,-2.2,2.3,6.8,11.2].map(v=>P.open(v,2.5,gal,gal+2.1))
 const cook=P.open(-8.9,7.0,0,1.0,{rise:3.3,n:24})
 for(const s of [1,-1])b.at(-NAVE-(s>0?0:.5),0,0,s>0?90:-90,g=>{   // the two faces of the west arcade wall
  const f=q=>s>0?q:{...q,x:-q.x}
  P.wall(g,-inY,inY,0,gal,[...lows,cook].map(f),{t:.5});P.wall(g,-inY,inY,gal,s>0?SPRING+1.2:9.5,ups.map(f),{t:.5})
  if(s>0){
   for(const q of lows)P.surround(g,q,{w:.24,proud:.08,sill:false});P.surround(g,cook,{w:.36,proud:.12,sill:false});P.voussoirs(g,{...cook,w:7.7,rise:3.65},{w:.3,count:17,proud:.08})
   for(const q of ups)P.surround(g,q,{w:.24,proud:.08,sill:false,key:false})
   P.band(g,[[-inY,0,gal-.42],[inY,0,gal-.42]],.14,.34,T.trim,'Trim',false)
   for(const v of [-ends,-4.45,.05,4.55,9.05,ends])P.column(g,v,-.10,0,gal-.4,.2)
   for(const v of [-ends,...piers,ends])P.column(g,v,-.08,gal,2.1,.15)
   for(const q of ups)P.balustrade(g,[q.x-1.2,.25,gal],[q.x+1.2,.25,gal],{ends:false,h:.95,step:.28,r:.07,solid:false})
   for(const v of [-4.45,.05,4.55,9.05])P.sconce(g,v-.55,2.6,{y:-.02})
  }
 })
 // Gallery floor and its ceiling, the aisles' ceilings.
 b.box(-12.95,0,gal-.35,3.0,2*inY,.35,'Wood','e8c39a');b.box(-12.95,0,9.5,3.9,2*inY,.2,'Wood','d8b58e');b.solid(-12.95,0,gal-.35,3.0,2*inY,.35);b.solid(-NAVE-.25,0,gal,.5,2*inY,1)
 for(const [y0,y1] of [[-13.4,-12.4],[-5.4,-3.55],[-.85,.95],[3.65,5.45],[8.15,9.85],[12.55,13.4]])b.solid(-NAVE-.25,(y0+y1)/2,0,.5,y1-y0,gal)
 // East: tall piers carry the trusses; the light falls between them.
 for(const y of [-ends,...piers,ends]){
  P.column(b,NAVE+.2,y,0,SPRING,.42,{gilt:true,n:16});b.solid(NAVE+.2,y,0,1.1,1.1,SPRING)
 }
 b.box(NAVE+.2,0,SPRING,.9,2*inY,.5,'Trim',T.trim);b.box(NAVE+.35,0,SPRING+.5,.6,2*inY,1.5,'Ashlar',T.stone);b.box(12.95,0,9.5,3.2,2*inY,.2,'Wood','d8b58e')
 b.box(-NAVE-.2,0,SPRING,.9,2*inY,.5,'Trim',T.trim)
 // The bowed ceiling, in boards.
 const n=20
 for(let i=0;i<n;i++){
  const a=vault(lerp(-SPAN,SPAN,i/n)),c=vault(lerp(-SPAN,SPAN,(i+1)/n)),L=(i+.5)/n*R*2*SPAN
  const rep=1.6/b.k,u=i*R*2*SPAN/n/rep,v=(i+1)*R*2*SPAN/n/rep
  for(let j=0;j<7;j++){const y0=lerp(-inY,inY,j/7),y1=lerp(-inY,inY,(j+1)/7);b.face([[a[0],y0,a[1]],[a[0],y1,a[1]],[c[0],y1,c[1]],[c[0],y0,c[1]]],'Wood','ffe9cd',{uv:[[u,y0/rep],[u,y1/rep],[v,y1/rep],[v,y0/rep]]})}
 }
 // The end walls go up to the vault.
 for(const s of [-1,1])for(let i=0;i<n;i++){const a=vault(lerp(-SPAN,SPAN,i/n)),c=vault(lerp(-SPAN,SPAN,(i+1)/n)),y=s*(inY-.012),z=EAVE-.25;if(max(a[1],c[1])<=z)continue;const q=[[a[0],y,z],[c[0],y,z],[c[0],y,max(c[1],z)],[a[0],y,max(a[1],z)]];b.face(s>0?q:q.reverse(),'Ashlar','fff3da')}
 // Painted trusses: a bow under the boards, a lower chord that meets it at the piers, rings and struts
 // between the two, a curved brace from each pier, gilt bosses where they join.
 const green='24715f',light='2f8a72',at=(t,d)=>{const r=R-d;return [r*sin(t),CZ+r*cos(t)]},depth=t=>.36+.95*(1-(t/SPAN)**2)
 const chord=x=>{let a=0,c=SPAN;for(let i=0;i<30;i++){const t=(a+c)/2;if(at(t,depth(t))[0]<abs(x))a=t;else c=t}return at(a,depth(a))[1]}
 for(const y of piers){
  const bow=d=>Array.from({length:29},(_,i)=>{const t=lerp(-SPAN,SPAN,i/28),p=at(t,d(t));return [p[0],y,p[1]]})
  b.sweep(bow(()=>.02),P.soft(-.34,-.17,0,.17,.05),'Iron',green,{up:[0,-1,0]});b.sweep(bow(()=>.02),P.soft(-.39,-.08,-.32,.08,.02),'Gold','ffffff',{up:[0,-1,0]})
  b.sweep(bow(t=>depth(t)),P.soft(-.13,-.13,.13,.13,.04),'Iron',light,{up:[0,-1,0]})
  for(let k=-5;k<=5;k++){
   const t=k/6*SPAN,a=at(t,.3),c=at(t,depth(t));b.bar([a[0],y,a[1]],[c[0],y,c[1]],.15,.15,'Iron',light);b.ball(c[0],y,c[1],.125,'Gold','ffffff',10,6)
   if(k<5){const u=(k+.5)/6*SPAN,d=(.34+depth(u)-.13)/2,r=(depth(u)-.13-.34)/2,m=at(u,d);if(r>.12){b.hoop([m[0],y,m[1]],r*.86,.045,[1,0,0],[0,0,1],'Iron',light,20,6);b.ball(m[0],y,m[1],.06,'Gold','ffffff',8,5);for(let q=0;q<4;q++){const g=q*PI/2+PI/4-u;b.bar([m[0],y,m[1]],[m[0]+r*.86*cos(g),y,m[1]+r*.86*sin(g)],.035,.035,'Gold','ffffff')}}}
  }
  // Where the truss lands: a post on a corbel before the pier, and a knee brace that ends on the lower chord.
  for(const s of [-1,1]){
   const x=NAVE-.42,foot=SPRING-2.7,A=[x-.08,foot+.35],C=[7.9,chord(7.9)-.06],M=[(A[0]+C[0])/2+.42,(A[1]+C[1])/2+.36]
   const p=Array.from({length:15},(_,i)=>{const t=i/14,u=1-t;return [s*(u*u*A[0]+2*u*t*M[0]+t*t*C[0]),y,u*u*A[1]+2*u*t*M[1]+t*t*C[1]]})
   b.sweep(p,P.soft(-.12,-.12,.12,.12,.04),'Iron',green,{up:[0,-1,0]})
   b.box(s*x,y,foot,.24,.28,chord(x)-foot+.12,'Iron',green);P.column(b,s*x,y,foot-.8,.8,.16,{gilt:true});b.ball(s*x,y,foot-.86,.17,'Gold','ffffff',12,7)
   // The spandrel between brace, post and chord: one gilt ring.
   const m=[9.72,chord(9.72)-.74];b.hoop([s*m[0],y,m[1]],.34,.04,[1,0,0],[0,0,1],'Iron',light,22,6);b.hoop([s*m[0],y,m[1]],.18,.025,[1,0,0],[0,0,1],'Gold','ffffff',16,5)
  }
  const c=at(0,depth(0));b.at(0,y,c[1]-.12,0,g=>g.lathe([[.0,-.62],[.07,-.52],[.04,-.44],[.15,-.3],[.2,-.16],[.12,-.04],[.18,.02],[.18,.1]],12,'Gold','ffffff',{crease:60}))
 }
 for(const t of [-.82,-.62,-.42,-.21,0,.21,.42,.62,.82]){const p=vault(t*SPAN),w=t?.15:.24;b.box(p[0],0,p[1]-.2,w,2*inY,.2,'Iron',t?light:green)}
 // Common rafters of oak, close together, under the boards.
 for(let i=0;i<30;i++){const y=lerp(-inY+.3,inY-.3,i/29);b.sweep(Array.from({length:17},(_,k)=>{const p=at(lerp(-SPAN,SPAN,k/16),.02);return [p[0],y,p[1]]}),P.soft(-.11,-.05,0,.05,.02),'Wood','c79a70',{up:[0,-1,0]})}
 // Lanterns hang in the middle of the bays, from the boards.
 for(const y of [-11.2,-2.2,6.8])P.hanging(b,0,y,CROWN-.1,4.2,.55,{range:16,power:2.2});for(const y of [-6.7,2.3,11.0])for(const s of [-1,1])P.hanging(b,s*7,y,vault(asin(7/R))[1]-.1,3.4,.42,{light:y!==2.3,range:13,power:1.5})
 // Banners hang from the trusses, across the nave: a rod on two chains from the lower chord, clear of every wall.
 for(const y of piers.slice(0,4))for(const s of [-1,1]){const x=s*4.7,w=1.35,z=chord(5.6)-.62;b.at(x,y+.05,z,0,g=>P.banner(g,0,0,0,w,3.3,{off:0,still:true,hang:false}));for(const e of [-1,1]){const X=x+e*w*.42;b.bar([X,y+.03,z],[X,y+.03,chord(X)],.03,.03,'Gold','ffffff')}}
 // The dais: five steps, a table, the lectern, the sphere before the window.
 const y0=8.2
 P.stairs(b,0,y0-1.4,.03,12.5,DAIS,1.4);b.box(0,(y0+inY)/2,.03,14.6,inY-y0,DAIS,'Trim','f6e2bd',{skip:'bn'});b.solid(0,(y0+inY)/2,0,14.6,inY-y0,DAIS+.02)
 b.face([[-7.3,y0,DAIS+.04],[7.3,y0,DAIS+.04],[7.3,inY,DAIS+.04],[-7.3,inY,DAIS+.04]],'Marble','ffffff')
 b.low(DAIS,b=>{for(const s of [-1,1]){b.box(s*3.6,y0+3.4,DAIS,4.6,.95,1.0,'Wood','f0cda6');b.box(s*3.6,y0+3.4,DAIS+1,4.8,1.1,.09,'Wood','ffe2bd');for(const x of [2.1,3.6,5.1])b.box(s*x,y0+2.91,DAIS+.2,1.1,.04,.6,'Wood','b98b62')}
 b.box(0,y0+1.4,DAIS,1.1,.8,1.15,'Wood','f0cda6');b.face([[-.65,y0+.9,DAIS+1.15],[.65,y0+.9,DAIS+1.15],[.65,y0+1.85,DAIS+1.5],[-.65,y0+1.85,DAIS+1.5]],'Wood','ffe2bd');b.at(0,y0+.98,DAIS+.98,0,g=>g.face([[-.36,0,-.8],[.36,0,-.8],[.36,0,0],[-.36,0,0]],'Runner','ffffff',{uv:[[0,0],[1,0],[1,1],[0,1]]}));b.solid(0,y0+1.4,DAIS,1.2,.9,1.3)})
 b.bar([0,y0+3.5,DAIS],[0,y0+3.5,DAIS+3.2],.1,.1,'Brass','ffffff');P.armillary(b,0,y0+3.5,DAIS+5.2,1.9)
 for(const s of [-1,1])b.at(s*6.2,inY-.05,0,0,g=>P.banner(g,0,0,7.0,1.2,3.6,{off:.2,still:true}))
 for(const s of [-1,1]){b.at(s*6.6,y0+3.8,DAIS,0,g=>{g.lathe([[.22,0],[.22,.1],[.07,.2],[.06,2.1],[.12,2.2]],10,'Iron',frame);P.lamp(g,0,0,2.2,.2,{light:false})})}
 // The way up the middle of the floor: teal borders and the compass.
 for(const s of [-1,1]){b.box(s*2.0,-2.6,.03,.34,18.4,.012,'Inlay','3f8f88',{skip:'b'});b.box(s*2.26,-2.6,.03,.05,18.4,.014,'Gilt','ffffff',{skip:'b'})}
 P.disc(b,0,-4.4,.046,0,1.85,'Inlay','efe0bf');P.disc(b,0,-4.4,.05,1.6,1.82,'Inlay','3f8f88');P.disc(b,0,-4.4,.052,1.38,1.44,'Gilt','ffffff');P.star(b,0,-4.4,.056,1.5,{hi:'3f9a92',lo:'236a68',points:8})
}
function kitchen(b){
 b.shade=p=>1-.18*Math.exp(-Math.max(0,p[2])/1.0)
 // Annex on the west: the kitchen toward the front, the store behind it.
 const x0=-23,x1=-X,y0=-13.4,y1=1.2,h=4.9
 const arches=[-21.0,-17.4].map(x=>P.open(x,2.8,0,2.1))
 b.at(0,y0,0,0,g=>{P.wall(g,x0,x1,0,h,arches,{t:.5,back:true,inner:'Trim'});for(const q of arches)P.surround(g,q,{sill:false,w:.3});for(const x of [-22.8,-19.2,-15.4])P.sconce(g,x,2.6)})
 b.at(x0,0,0,-90,g=>{const q=[-.0,4.2,8.4,12.0].map(v=>P.open(v,1.3,1.2,2.4));P.wall(g,-y1,-y0,0,h,q,{t:.5,back:true,inner:'Trim'});for(const k of q)P.window(g,k,{frame})})
 b.at(0,y1,0,180,g=>P.wall(g,-x1,-x0,0,h,[],{t:.5,back:true,inner:'Trim'}))
 b.face([[x0,y0,.034],[x1,y0,.034],[x1,y1,.034],[x0,y1,.034]],'Paving','f2d9b8')
 b.box(-19,-2.2,0,8,.4,h,'Ashlar',T.stone);b.solid(-19,-2.2,0,8,.4,h);b.solid(x0+.25,(y0+y1)/2,0,.5,y1-y0,h);b.solid(-19,y1-.25,0,8,.5,h)
 for(const x of [-22.7,-19.2,-15.5])b.solid(x,y0+.25,0,.8,.5,h);for(const x of arches)b.solid(x.x,y0+.1,0,2.8,.5,1)
 for(const q of arches)b.box(q.x,y0+.1,0,2.8,.5,1,'Wood','f0cda6');
 b.at((x0+x1)/2,(y0+y1)/2,0,0,g=>P.hip(g,x1-x0,y1-y0,[[0,0],[2.2,1.15],[4.5,2.1]],'Barrel',T.ember,{over:.55,z:h+.05,trim:null}))
 P.crown(b,[[x1,y1,h-.5],[x0,y1,h-.5],[x0,y0,h-.5],[x1,y0,h-.5]],.8,{closed:false,step:.5})
 // Counter to the hall under the great arch, ranges, shelves, hanging pans.
 b.low(0,b=>{b.box(-14.7,-8.6,.03,.95,6.4,1.0,'Wood','e8bd92');b.box(-14.7,-8.6,1.03,1.2,6.7,.09,'Trim','f6e2bd');b.solid(-14.7,-8.6,0,1.2,6.7,1.1);for(const y of [-11,-9.4,-7.8,-6.2])b.box(-14.2,y,.2,.05,1.2,.65,'Wood','b98b62')
 b.box(-22.1,-7.6,.03,1.0,7.6,.95,'Trim','d9b98f');b.box(-22.1,-7.6,.98,1.06,7.7,.07,'Iron','4a4d55');b.solid(-22.1,-7.6,0,1.1,7.6,1)
 for(const y of [-10.2,-7.6,-5.0]){b.box(-21.62,y,.25,.06,1.1,.5,'Lamp','ffffff');b.at(-22.1,y,1.05,0,g=>g.lathe([[.28,0],[.34,.08],[.34,.42],[.38,.44],[.30,.44],[.28,.40],[0,.38]],14,'Brass','ffffff',{crease:40}))}
 b.light(-19,-7.8,3.3,{range:9,power:2.2,color:'ffb765'});b.light(-21.4,-7.6,1.4,{range:6,power:1.4,color:'ff9a48'})
 b.bar([-17.0,-11.8,3.5],[-17.0,-4.2,3.5],.07,.07,'Brass','ffffff')
 for(let i=0;i<10;i++){const y=-11.5+i*.78,s=.8+.4*hash(i,3);b.bar([-17,y,3.5],[-17,y,3.1],.025,.025,'Iron','4a4d55');b.at(-17,y,3.1-.45*s,0,g=>g.lathe(i%3?[[0,0],[.17,.02],[.2,.12],[.2,.3],[.17,.3],[.16,.06],[0,.05]]:[[0,0],[.10,.02],[.16,.14],[.12,.3],[.07,.34]],12,i%2?'Brass':'Gold','ffc08a',{crease:40}),s)}
 for(const z of [1.7,2.35,3.0]){b.box(-19,-2.62,z,6.6,.42,.06,'Wood','e8bd92');for(let i=0;i<14;i++){const x=-22+i*.46,k=hash(i,z);b.at(x,-2.62,z+.06,0,g=>g.lathe(k>.5?[[.09,0],[.12,.1],[.12,.26],[.06,.32],[.07,.36]]:[[.08,0],[.14,.10],[.10,.22],[.11,.25]],9,k>.75?'Brass':'Paint',['d8b48a','7fa7a0','c9794a','efe2c4'][i%4],{crease:45}))}}
 b.box(-18.2,-7.6,.03,2.2,3.6,.9,'Wood','f0cda6');b.box(-18.2,-7.6,.93,2.4,3.8,.08,'Wood','ffe2bd');b.solid(-18.2,-7.6,0,2.4,3.8,1)
 for(let i=0;i<9;i++)b.ball(-18.9+.36*(i%5),-8.9+.55*Math.floor(i/5)+.2*(i%2),1.10,.15,'Paint',['d99a52','e0ac66','c98743'][i%3],9,6,.7)
 for(let i=0;i<6;i++)b.ball(-18.6+.3*(i%3),-6.6+.3*Math.floor(i/3),1.10,.11,'Paint',['c9463a','79a83c','e2a83a'][i%3],8,6)
 })
 // The store: stacked tables and chairs on a trolley are in the furniture.
}
module.exports={shell,roof,inside,kitchen,X,Y,EAVE,DAIS,NAVE}
