// The Great Hall: one room, two uses. Its middle is the origin, its front looks south.
// Outside: a long front of seven bays under one roof of ribbed copper, its middle one great arch. Inside: a bowed roof of painted
// trusses over the nave, an arcade with a gallery on the west, a broad aisle with tall lights on the east, a dais
// before the north window. The kitchen and the store lie in the west end, behind the wall at -IN.
const P=require('./parts.cjs'),{theme:T}=require('./materials.cjs')
const {lerp,hash,PI}=require('./core.cjs')
const {sin,cos,abs,sqrt,asin,max,min}=Math
const X=22,IN=15,Y=14,EAVE=11.6,THICK=.6
const NAVE=11,SPRING=8.5,CROWN=12.4,DAIS=1
const R=(NAVE*NAVE+(CROWN-SPRING)**2)/(2*(CROWN-SPRING)),CZ=CROWN-R,SPAN=asin(NAVE/R)
const vault=t=>[R*sin(t),CZ+R*cos(t)]       // t from -SPAN to SPAN
const bays=[-18.65,-13,-7.7,7.7,13,18.65],ribs=[-21.4,-15.75,-10.35,10.35,15.75,21.4] // the windows of the front, and the pilasters between
const frame='2c6f62'
function ground(b){b.shade=(p,n)=>1-.20*Math.exp(-Math.max(0,p[2])/1.1)-.10*Math.exp(-abs(p[2]-EAVE+.2)/.5)*(abs(n[2])<.5?1:0)}

// A scroll of painted iron that carries the eaves, before a pilaster.
function eavescroll(g,x){
 const q=Array.from({length:11},(_,i)=>{const a=i/10*PI/2;return [x,-.26-.86*(1-cos(a)),9.75+1.5*sin(a)]})
 g.sweep(q,P.soft(-.07,-.07,.07,.07,.02),'Iron',frame,{up:[1,0,0]});g.hoop([x,-.50,10.95],.17,.035,[0,1,0],[0,0,1],'Gold','ffffff',16,5)
}
function shell(b){
 ground(b)
 const base=P.rectPath(-X,-Y,X,Y,0)
 // South front.
 const lower=bays.map(x=>P.open(x,3.2,.95,2.55)),upper=bays.map(x=>P.open(x,3.4,5.3,7.9))
 const gate=P.open(0,4.0,0,2.5),side=[-2.72,2.72].map(x=>P.open(x,.72,.45,3.7)),GR=3.2,GS=7.9,great=P.open(0,2*GR,4.95,GS,{n:24})
 b.at(0,-Y,0,0,g=>{
  P.wall(g,-X,X,0,4.75,[...lower,...side,gate],{t:THICK,back:true,inner:'Ashlar'})
  P.wall(g,-X,X,4.75,EAVE,[...upper,great],{t:THICK,back:true,inner:'Ashlar'})
  for(const q of [...lower,...side])P.window(g,q,{mat:'Stained',both:true,frame,...q.w<1&&{surround:false}})
  for(const q of upper)P.window(g,q,{mat:q.x<-IN?'Glow':'Stained',both:q.x>-IN,frame,surround:{w:.24,proud:.14}})
  P.surround(g,gate,{w:.21,proud:.10,sill:false,key:false});P.glaze(g,great,{mat:'Stained',both:true,frame,across:6,up:1})
  // The gate: two glazed leaves that fill the arch, folded back flat on the inner wall, between the gate and the windows.
  P.hung(g,gate,{y:THICK+.09,turn:177,wood:false,tint:frame,open:true})
  // One great arch over both storeys, in a frontispiece that stands before the wall: the gate, its side lights, a
  // transom, and the light with the gilt compass.
  const n=24,ro=4.6,zc=8.5,y=-.55,arc=(r,z,i)=>[r*cos(PI*i/n),z+r*sin(PI*i/n)]
  const inner=[[GR,GS],...Array.from({length:n+1},(_,i)=>arc(GR,GS,i)),[-GR,GS]],outer=[[ro,GS],...Array.from({length:n+1},(_,i)=>arc(ro,zc,i)),[-ro,GS]]
  for(const s of [-1,1])g.box(s*(GR+ro)/2,y/2,0,ro-GR,-y,GS,'Ashlar',T.stone,{skip:'bnt'})
  for(let i=0;i<inner.length-1;i++){const [a,c,A,C]=[inner[i],inner[i+1],outer[i],outer[i+1]]
   const q=[[A[0],y,A[1]],[C[0],y,C[1]],[c[0],y,c[1]],[a[0],y,a[1]]];g.face(i?i===inner.length-2?[q[0],q[1],q[3]]:q:[q[0],q[1],q[2]],'Ashlar',T.stone)
   if(i&&i<inner.length-2)g.face([[a[0],0,a[1]],[a[0],y,a[1]],[c[0],y,c[1]],[c[0],0,c[1]]],'Trim',T.trim)
   if(i&&i<inner.length-2){g.face([[A[0],1.4,A[1]],[C[0],1.4,C[1]],[C[0],y,C[1]],[A[0],y,A[1]]],'Seam',T.copper);g.face([[A[0],1.4,zc],[C[0],1.4,zc],[C[0],1.4,C[1]],[A[0],1.4,A[1]]],'Ashlar',T.stone)}}
  // Its mouldings: round the opening from the ground up, and along the gable.
  const round=(r,z,foot)=>[[r,y,foot],[r,y,(foot+z)/2],...Array.from({length:n+1},(_,i)=>{const [x,Z]=arc(r,z,i);return [x,y,Z]}),[-r,y,(foot+z)/2],[-r,y,foot]]
  g.sweep(round(GR,GS,0),[[0,.10],[0,-.02],[.10,-.12],[.26,-.14],[.34,-.06],[.42,-.12],[.50,-.04],[.50,.10]].map(([u,v])=>[u,-v]).reverse(),'Trim',T.trim,{up:[0,-1,0]})
  g.sweep(Array.from({length:n+1},(_,i)=>{const [x,z]=arc(ro,zc,i);return [x,y,z]}),[[-.30,0],[.10,0],[.22,.16],[.22,.40],[.0,.46],[-.16,.30],[-.30,.22]],'Trim',T.trim,{up:[0,-1,0]})
  P.finial(g,0,y+.1,zc+ro+.2,1.35)
  g.box(0,-.14,4.62,2*GR-.02,.30,.20,'Trim',T.trim);g.box(0,-.19,4.82,2*GR-.02,.40,.12,'Gold','ffffff')
  const c=[0,y+.22,GS+.1]
  g.hoop(c,2.35,.10,[1,0,0],[0,0,1],'Gold','ffffff',56,8);g.hoop(c,1.75,.05,[1,0,0],[0,0,1],'Gold','ffffff',44,6);g.hoop(c,.5,.07,[1,0,0],[0,0,1],'Gold','ffffff',24,6)
  for(const a of [0,1,2,3].map(i=>PI/4+i*PI/2))g.bar([c[0]+2.35*cos(a),c[1],c[2]+2.35*sin(a)],[c[0]+(a<PI?3.16:3.3)*cos(a),c[1],c[2]+(a<PI?3.16:3.3)*sin(a)],.07,.07,'Gold','ffffff')
  for(let i=0;i<16;i++){const a=i*PI/8,k=i%4?i%2?1.72:2.25:2.85,w=i%4?.12:.24,e=PI/16,f=(r,t)=>[c[0]+r*cos(t),c[1]-.02-i*.004,c[2]+r*sin(t)];g.face([f(.36,a-.45),f(k,a),f(.14,a+PI)],'Gold','e9b25a');g.face([f(.14,a+PI),f(k,a),f(.36,a+.45)],'Gold','ffe0a0')}
  // A pier on either side of the arch, with the school's long banner and a lantern.
  for(const s of [-1,1]){
   g.box(s*5.15,-.46,0,1.25,.92,11.6,'Ashlar',T.stone,{skip:'bn'});g.box(s*5.15,-.46,0,1.45,1.12,.9,'Trim','f1dcb4',{skip:'bn'});g.box(s*5.15,-.46,11.6,1.6,1.3,.40,'Trim',T.trim)
   g.at(s*5.15,-.46,12.0,0,e=>{e.lathe([[.62,0],[.66,.2],[.42,.34],[.40,1.0],[.58,1.12],[.62,1.3],[.2,1.5]],12,'Trim',T.trim,{crease:50});P.finial(e,0,0,1.45,.9)})
   P.banner(g,s*5.15,-.95,11.0,1.12,4.9);g.solid(s*5.15,-.46,0,1.45,1.12,5);g.solid(s*3.9,-.28,0,1.4,.56,5);P.sconce(g,s*3.9,3.2,{y:y})
  }
  // Order of pilasters between the bays, and a scroll of painted iron under the eaves on each.
  for(const x of ribs){P.pilaster(g,x,.9,10.4,.72,.24,{gilt:true});eavescroll(g,x)}
  for(const x of ribs.filter(x=>abs(x)<20))P.sconce(g,x,3.1,{y:-.24})
  P.band(g,[[-X,0,4.55],[-5.85,0,4.55]],.18,.34,T.trim,'Trim',false);P.band(g,[[5.85,0,4.55],[X,0,4.55]],.18,.34,T.trim,'Trim',false)
 })
 for(const p of [[[5.9,-Y,0],[X,-Y,0],[X,Y,0],[14.4,Y,0]],[[11.4,Y,0],[-X,Y,0],[-X,-4.9,0]],[[-X,-Y,0],[-5.9,-Y,0]]])P.plinth(b,p,.9,.16,'ecd6ac',false)
 // East: giant lights. West: the windows of the kitchen, the store and the rooms over them.
 const tall=[-11.2,-6.7,-2.2,2.3,6.8,11.3].map(v=>P.open(v,2.9,1.5,7.4))
 b.at(X,0,0,90,g=>{
  P.wall(g,-Y,Y,0,EAVE,tall,{t:THICK,back:true,inner:'Ashlar'})
  for(const q of tall)P.window(g,q,{mat:'StainedTeal',both:true,frame,across:3,up:5,surround:{w:.32,proud:.13}})
  for(const v of [-13.4,-8.95,-4.45,.05,4.55,9.05,13.4]){P.pilaster(g,v,.9,10.4,.62,.22,{gilt:true});eavescroll(g,v)}
 })
 const west=[-11.3,-6.8,-2.3,2.2,6.7].map(v=>P.open(v,2.2,6.1,8.2)),cook=P.open(8.6,6.6,0,2.6,{rise:2.6}),store=P.open(1.5,1.5,0,2.3)
 // The wall between the hall and its west end: the kitchen's arch and the store's door below, lit rooms above.
 b.at(-IN,0,0,-90,g=>{
  const ups=west.concat(P.open(11.2,2.2,6.1,8.2))
  P.wall(g,-Y+THICK,Y-THICK,0,5.4,[cook,store],{t:THICK,back:true,inner:'Ashlar'})
  P.wall(g,-Y+THICK,Y-THICK,5.4,9.6,ups,{t:THICK,back:true,inner:'Ashlar'})
  for(const q of ups)P.window(g,q,{mat:'Glow',both:true,frame})
 })
 b.at(-X,0,0,-90,g=>{
  const v=[-11.2,-6.7,-2.2,2.3],low=v.map(x=>P.open(x,2.2,1.1,2.7)),up=[...v,6.8,11.3].map(x=>P.open(x,2.6,5.6,8.2))
  P.wall(g,-Y,Y,0,4.75,low,{t:THICK,back:true,inner:'Trim'});P.wall(g,-Y,Y,4.75,EAVE,up,{t:THICK,back:true,inner:'Trim'})
  for(const q of low)P.window(g,q,{mat:'Stained',both:true,frame});for(const q of up)P.window(g,q,{mat:'Glow',frame,surround:{w:.24,proud:.14}})
  for(const x of [-13.4,-8.95,-4.45,.05,4.55,9.05,13.4]){const z=x>4?5.6:.9;P.pilaster(g,x,z,11.3-z,.62,.22,{gilt:true});eavescroll(g,x)}
  P.band(g,[[-Y,0,4.55],[4.7,0,4.55]],.18,.34,T.trim,'Trim',false)
 })
 // North: the window that the dais stands before.
 const north=P.open(0,8.4,2.7,5.7,{n:26}),doorE=P.open(-12.9,2.2,0,2.6)
 b.at(0,Y,0,180,g=>{
  const small=[-18.65,-13.4,-8.6,8.6,13.4,18.65].map(x=>P.open(x,abs(x)<9?2:2.8,6.1,8.2)),low=[-18.65,13.4,18.65].map(x=>P.open(x,2.8,1.1,2.7)) // here x runs to the west
  const N=5,o={t:THICK,back:true,inner:'Ashlar'};P.wall(g,-N,N,0,EAVE,[north],o)
  for(const [a,c] of [[-X,-N],[N,X]]){const on=q=>q.x>a&&q.x<c;P.wall(g,a,c,0,4.95,[...low,doorE].filter(on),o);P.wall(g,a,c,4.95,EAVE,small.filter(on),o)}
  for(const q of low)P.window(g,q,{mat:'Stained',both:true,frame});for(const [a,c] of [[-X,-14.6],[-11.3,-5.2],[5.2,X]])P.band(g,[[a,0,4.55],[c,0,4.55]],.18,.34,T.trim,'Trim',false)
  P.surround(g,north,{w:.55,proud:.2});P.voussoirs(g,{...north,w:9.5,rise:4.75},{w:.4,count:23})
  P.glaze(g,north,{mat:'Glass',both:true,frame:'b98a3a',across:8,up:3,bar:.07});for(const q of small)P.window(g,q,{mat:q.x>IN?'Glow':'Stained',both:q.x<IN,frame})
  P.surround(g,doorE,{sill:false});P.hung(g,doorE,{y:.3,turn:95,wood:false,tint:frame,open:true})
  for(const x of [-21.4,-15.9,-10.9,-6.4,6.4,10.9,15.9,21.4]){P.pilaster(g,x,.9,10.4,.62,.22,{gilt:true});eavescroll(g,x)}
 })
 P.crown(b,P.rectPath(-X,-Y,X,Y,EAVE-.55),1.15,{step:.62})
 // Floor, walls for the walker.
 b.face([[-X,-Y,.03],[X,-Y,.03],[X,Y,.03],[-X,Y,.03]],'Marble','ffffff')
 for(const s of [-1,1])b.solid(s*12.1,-Y+.3,0,20,.8,EAVE)
 b.solid(0,-Y+.3,5.4,6,.8,5)
 b.solid(X-.3,0,0,.8,28,EAVE);b.solid(-X+.3,0,0,.8,28,EAVE);b.solid(-IN+.3,-13,0,.8,2,EAVE);b.solid(-IN+.3,-3.6,0,.8,2.7,5.4);b.solid(-IN+.3,6.4,0,.8,15.3,5.4)
 b.solid(-5.25,Y-.3,0,33.5,.8,EAVE);b.solid(18,Y-.3,0,8,.8,EAVE)
}
function roof(b){
 const z=EAVE+.42
 // A swept hip: steep at the foot, easy above, its ends steeper, so that the ridge is long.
 P.hip(b,2*X,2*Y,[[0,0],[1.3,1.15],[3.2,2.15],[6.2,3.2],[10,4.1],[14.75,4.8]],'Seam',T.copper,{over:1.0,z,ribs:1.06,gilt:5,ribTint:'8fdcbf',ends:.62,curve:true})
 const t=z+4.8,w=X+1.0-14.75*.62
 for(const k of [-1,-.5,0,.5,1])P.finial(b,k*w,0,t+.05,k?1:1.5)
 for(const s of [-1,1]){for(const e of [-1,1])P.finial(b,s*(X+.35),e*(Y+.35),z+.1,.95);for(const x of [-15.75,-10.35,10.35,15.75])P.finial(b,x,s*(Y+.8),z+.1,.62)}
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
 b.box(NAVE+.2,0,SPRING,.9,2*inY,.5,'Trim',T.trim);b.box(NAVE+.35,0,SPRING+.5,.6,2*inY,1.5,'Ashlar',T.stone);b.box(16.5,0,9.5,10.4,2*inY,.2,'Wood','d8b58e')
 for(const y of [-ends,...piers,ends]){b.box(16.5,y,9.08,10.0,.34,.42,'Wood','b98b62');b.box(X-THICK-.16,y,8.2,.32,.42,.9,'Trim',T.trim)}
 for(const y of [-11.2,-2.2,6.8])P.hanging(b,16.6,y,9.4,2.9,.42,{range:13,power:1.5})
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
 // The kitchen lies in the hall's west end toward the front, the store behind it; over both a floor of rooms.
 const y0=-Y+THICK,y1=-2.2,x0=-X+THICK,x1=-IN-THICK,m=(x0+x1)/2
 b.box(m,y1,0,x1-x0,.4,4.9,'Trim',T.stone);b.solid(m,y1,0,x1-x0,.4,4.9);b.box(m,0,4.9,x1-x0,2*(Y-THICK),.3,'Wood','d8b58e')
 for(let i=0;i<9;i++)b.box(m,-12+i*3,4.66,x1-x0,.26,.24,'Wood','b98b62')
 // Beside it, outside: the pantry's lean-to with its two arches on the quay.
 {const X0=-28.6,X1=-X,Y0=-13.2,Y1=-5.2,h=4.5,arches=[-26.9,-23.7].map(x=>P.open(x,2.6,0,1.9))
 b.at(0,Y0,0,0,g=>{P.wall(g,X0,X1,0,h,arches,{t:.5,back:true,inner:'Trim'});for(const q of arches)P.surround(g,q,{sill:false,w:.28});for(const x of [-28.4,-25.3,-22.2])P.sconce(g,x,2.5)})
 b.at(X0,0,0,-90,g=>{const q=[7.0,11.0].map(v=>P.open(v,1.5,1.2,2.3));P.wall(g,-Y1,-Y0,0,h,q,{t:.5,back:true,inner:'Trim'});for(const k of q)P.window(g,k,{frame})})
 b.at(0,Y1,0,180,g=>P.wall(g,-X1,-X0,0,h,[],{t:.5,back:true,inner:'Trim'}))
 b.face([[X0,Y0,.034],[X1,Y0,.034],[X1,Y1,.034],[X0,Y1,.034]],'Paving','f2d9b8');b.box((X0+X1)/2,(Y0+Y1)/2,h-.16,X1-X0-.8,Y1-Y0-.8,.1,'Wood','d8b58e')
 b.at((X0+X1)/2,(Y0+Y1)/2,0,0,g=>P.hip(g,X1-X0,Y1-Y0,[[0,0],[1.8,.95],[3.7,1.75]],'Barrel',T.ember,{over:.55,z:h+.05,trim:null}))
 P.crown(b,[[X1,Y1,h-.5],[X0,Y1,h-.5],[X0,Y0,h-.5],[X1,Y0,h-.5]],.8,{closed:false,step:.5})
 for(const q of arches)b.box(q.x,Y0+.1,0,2.6,.5,1,'Wood','f0cda6');b.solid((X0+X1)/2,(Y0+Y1)/2,0,X1-X0,Y1-Y0,h)
 for(const z of [1.2,1.9,2.6]){b.box(-25.3,Y1-.75,z,5.2,.42,.06,'Wood','e8bd92');for(let i=0;i<11;i++){const x=-27.6+i*.46,k=hash(i,z+5);b.at(x,Y1-.75,z+.06,0,g=>g.lathe(k>.5?[[.09,0],[.12,.1],[.12,.26],[.06,.32],[.07,.36]]:[[.08,0],[.14,.10],[.10,.22],[.11,.25]],9,k>.75?'Brass':'Paint',['d8b48a','7fa7a0','c9794a','efe2c4'][i%4],{crease:45}))}}
 b.light(-25.3,-9.6,3.0,{range:8,power:1.8,color:'ffb765'})}
 // Counter to the hall under the great arch, ranges, shelves, hanging pans.
 b.low(0,b=>{b.box(-14.7,-8.6,.03,.95,6.4,1.0,'Wood','e8bd92');b.box(-14.7,-8.6,1.03,1.2,6.7,.09,'Trim','f6e2bd');b.solid(-14.7,-8.6,0,1.2,6.7,1.1);for(const y of [-11,-9.4,-7.8,-6.2])b.box(-14.2,y,.2,.05,1.2,.65,'Wood','b98b62')
 b.box(-20.75,-7.6,.03,1.0,7.6,.95,'Trim','d9b98f');b.box(-20.75,-7.6,.98,1.06,7.7,.07,'Iron','4a4d55');b.solid(-20.75,-7.6,0,1.1,7.6,1)
 for(const y of [-10.2,-7.6,-5.0]){b.box(-20.27,y,.25,.06,1.1,.5,'Lamp','ffffff');b.at(-20.75,y,1.05,0,g=>g.lathe([[.28,0],[.34,.08],[.34,.42],[.38,.44],[.30,.44],[.28,.40],[0,.38]],14,'Brass','ffffff',{crease:40}))}
 b.light(-18.3,-7.8,3.3,{range:9,power:2.2,color:'ffb765'});b.light(-20,-7.6,1.4,{range:6,power:1.4,color:'ff9a48'})
 b.bar([-17.0,-11.8,3.5],[-17.0,-4.2,3.5],.07,.07,'Brass','ffffff')
 for(let i=0;i<10;i++){const y=-11.5+i*.78,s=.8+.4*hash(i,3);b.bar([-17,y,3.5],[-17,y,3.1],.025,.025,'Iron','4a4d55');b.at(-17,y,3.1-.45*s,0,g=>g.lathe(i%3?[[0,0],[.17,.02],[.2,.12],[.2,.3],[.17,.3],[.16,.06],[0,.05]]:[[0,0],[.10,.02],[.16,.14],[.12,.3],[.07,.34]],12,i%2?'Brass':'Gold','ffc08a',{crease:40}),s)}
 for(const z of [1.7,2.35,3.0]){b.box(-18.5,-2.62,z,5.4,.42,.06,'Wood','e8bd92');for(let i=0;i<11;i++){const x=-20.8+i*.46,k=hash(i,z);b.at(x,-2.62,z+.06,0,g=>g.lathe(k>.5?[[.09,0],[.12,.1],[.12,.26],[.06,.32],[.07,.36]]:[[.08,0],[.14,.10],[.10,.22],[.11,.25]],9,k>.75?'Brass':'Paint',['d8b48a','7fa7a0','c9794a','efe2c4'][i%4],{crease:45}))}}
 b.box(-18.2,-7.6,.03,2.2,3.6,.9,'Wood','f0cda6');b.box(-18.2,-7.6,.93,2.4,3.8,.08,'Wood','ffe2bd');b.solid(-18.2,-7.6,0,2.4,3.8,1)
 for(let i=0;i<9;i++)b.ball(-18.9+.36*(i%5),-8.9+.55*Math.floor(i/5)+.2*(i%2),1.10,.15,'Paint',['d99a52','e0ac66','c98743'][i%3],9,6,.7)
 for(let i=0;i<6;i++)b.ball(-18.6+.3*(i%3),-6.6+.3*Math.floor(i/3),1.10,.11,'Paint',['c9463a','79a83c','e2a83a'][i%3],8,6)
 })
 // The store: stacked tables and chairs on a trolley are in the furniture.
}
module.exports={shell,roof,inside,kitchen,X,IN,Y,EAVE,DAIS,NAVE}
