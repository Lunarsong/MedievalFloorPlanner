// The Archive Wing: books under slate. A tall range with a great window to the south, a lower wing to the north, a lodge
// with a terrace for reading on its roof; between them four terraces climb from the Rain Court, and stairs go on up, to the
// tower where the skywalk from the Meridian comes in, and to the roof of the lodge. Drawn about its own origin, its ground at 0.
const P=require('./parts.cjs'),F=require('./flora.cjs'),R=require('./terrain.cjs'),S=require('./furnish.cjs'),B=require('./buildings.cjs'),V=require('./gardens.cjs'),W=require('./wings.cjs'),{theme:T}=require('./materials.cjs')
const {unit,lerp,hash,PI,TAU}=require('./core.cjs'),{sin,cos,abs,max,min,round,hypot,atan2,sqrt}=Math
const D=180/PI,frame='2c6f62',{grounded,rows,wing,skylight,chimney,dormer,oculus}=B,{around,post}=W
// The library: its middle, half its width within, its ends; the floor and the two galleries, the galleries' edge from the
// middle; where the lower one begins and where the upper one does; the windows of the east.
const lib={x:10,w:6.0,y0:-17.1,y1:20.1,G:3,U:6.7,V:10.1,e:3.2,s:-8.6,t:-1.6,n:16.4,h:13.2,roof:5.8,bays:Array.from({length:11},(_,i)=>-15.5+3.4*i),door:1.2}
const SKY=5.6,TOWER=-14,DECK=6.7,T0=[-16,-11,-6,-1,3.6]
const terrace=i=>.75*(i+1)

function archive(b){
 grounded(b);const {x:X,G,h,roof,bays}=lib,tint=T.archive,half=6.4,ya=lib.y0-.4,yz=lib.y1+.4,L=yz-ya
 wing(b,[[X,ya],[X,yz]],half,h,{roof,mat:'Slate',tint,band:6.35,skin:{back:true,inner:'Trim',innerTint:'fff1d6'},glaze:{mat:'Stained',both:true,y:.2,across:3,up:2},
  openings:(s,i,l)=>s==='start'?[P.open(l/2,7.0,3.75,7.0,{n:28})]:s==='r'?bays.flatMap(y=>[P.open(y-ya,1.8,4.0,5.5),P.open(y-ya,1.7,7.3,8.8),P.open(y-ya,1.5,10.7,11.9)])
   :s==='l'?[...bays.slice(1,10).map(y=>P.open(yz-y,1.5,10.7,11.9)),...[-5.3,-2.2,4.6,7.8].map(y=>P.open(yz-y,1.8,7.3,8.8)),...[-5.3,-2.2,4.6,7.8].map(y=>P.open(yz-y,2.0,4.0,5.3)),P.open(yz-lib.door,2.4,G,5.3,{door:'hung'})]:null,
  dress:(g,s,i,l)=>{P.band(g,[[0,0,9.75],[l,0,9.75]],.11,.2,T.trim,'Trim',false)
   if(s==='start'){P.voussoirs(g,P.open(l/2,7.8,0,7.0),{w:.5,count:23});for(const x of [1.2,l-1.2])P.banner(g,x,0,h-1.0,1.15,4.4)}
   if(s!=='l')P.band(g,[[0,0,G-.35],[l,0,G-.35]],.12,.22,T.trim,'Trim',false)
   if(s==='r'){for(const k of [.2,.55,.9])F.ivy(g,l*k,0,.2,1.8,6.4,i*5+round(k*9),{climb:true});for(let k=1;k<bays.length;k++)P.pilaster(g,bays[k]-1.7-ya,.8,h-1.4,.55,.14)}
   if(s==='l'){P.surround(g,P.open(yz-lib.door,3.2,G,5.5),{sill:false,w:.3,proud:.16});for(const y of [-.5,2.9])P.pilaster(g,yz-y,G,h-G-.6,.6,.16)}}})
 for(const s of [-1,1]){skylight(b,[X,-15.4],[X,-4.4],half,h,roof,s);skylight(b,[X,-2.6],[X,8.4],half,h,roof,s)}
 b.at(X,ya-.06,0,0,g=>{oculus(g,h+2.3,.95);P.finial(g,0,0,h+roof+.25,1.2)});P.finial(b,X,yz,h+roof+.25,1.1);chimney(b,X+3.4,15,h+2.6,4.6,1.5);P.crest(b,[X,ya+1,h+roof+.22],[X,yz-1,h+roof+.22],{h:.55,step:1.2})
 // A lantern of glass on the ridge, over the crossing.
 b.at(X,lib.door,h+roof-.9,0,g=>{g.lathe([[1.75,0],[1.75,1.0],[1.95,1.1],[1.95,1.25],[0,1.25]],8,'Ashlar',T.stone,{facet:true});g.lathe([[1.6,1.25],[1.6,3.1]],8,'GlowTeal','ffffff',{facet:true});for(let i=0;i<8;i++){const a=TAU*i/8;g.bar([1.62*cos(a),1.62*sin(a),1.25],[1.62*cos(a),1.62*sin(a),3.1],.14,.14,'Trim',T.trim)}g.lathe([[1.95,3.1],[2.0,3.25],[1.8,3.3],[1.2,4.1],[.4,4.8],[0,5.2]],8,'Slate',tint,{facet:true});P.finial(g,0,0,5.1,.9)})
 // The north wing, behind the terraces.
 const lit={mat:'Slate',tint,curve:.4}
 wing(b,[[4,16],[-13.5,16]],4.4,8.8,{...lit,roof:3.9,list:[[1.1,3.0,1.6],[5.7,6.9,1.4]],bay:3.3,band:4.9,ends:false,openings:(s,i,l)=>s==='l'?[5.2,8.4,11.6,14.8].flatMap(x=>[P.open(x,1.7,max(1.1,G+.7-.25*(x-5.2)),4.2),P.open(x,1.4,5.9,7.1)]).filter(q=>q.x<17):null})
 for(const x of [-8.6,-4.6,-.6])for(const s of [0,180])b.at(x,16+(s?3.2:-3.2),9.35,s,g=>dormer(g,1.15,tint,'Slate'));chimney(b,1.8,18.2,10.2,3.0,1.2)
 // The lodge to the south: rooms below, and on its roof a terrace for reading.
 const y0=-17.4,y1=-8.8,lx0=-13.5,lx1=3.7
 around(b,[[lx0,y0],[lx1,y0],[lx1,y1],[lx0,y1]],(g,l,i)=>{if(i===1)return;const q=i===2?rows(l,[[4.0,5.0,1.2]],3.2):rows(l,[[1.2,3.1,1.8]],3.4);P.wall(g,0,l,0,DECK-.1,q,{t:.4});for(const k of q)P.window(g,k,{frame,surround:{w:.26,proud:.1}});if(i!==2)P.plinth(g,[[0,0,0],[l,0,0]],.8,.14,'ecd6ac',false);P.crown(g,[[0,0,DECK-.55],[l,0,DECK-.55]],.85,{closed:false,step:.6});for(const x of i===1?[]:[.35,l-.35])P.pilaster(g,x,.8,DECK-2.0,.6,.16);if(i===0)for(const x of [l*.28,l*.72])F.ivy(g,x,0,.2,1.8,4.8,round(x)+3,{climb:true})})
 b.solid((lx0+lx1)/2,(y0+y1)/2,0,lx1-lx0,y1-y0,DECK);b.face([[lx0-.3,y0-.3,DECK+.012],[lx1,y0-.3,DECK+.012],[lx1,y1+.3,DECK+.012],[lx0-.3,y1+.3,DECK+.012]],'Paving','ffffff')
 const rail=(p,q)=>P.balustrade(b,[...p,DECK],[...q,DECK],{h:.8,step:.34,pier:3.2});rail([lx0+.1,y0+.1],[lx1-.1,y0+.1]);rail([lx0+.1,y0+.1],[lx0+.1,y1-.1]);rail([-5.3,y1-.1],[lx1-.2,y1-.1]);rail([lx0+.1,y1-.1],[-7.9,y1-.1])
 // A pergola grown over with roses, desks in its shade, pots, and the long door to the library's gallery.
 for(const x of [-12,-8.4,-4.8,-1.2])for(const y of [y0+1.0,y0+4.6])P.column(b,x,y,DECK,2.7,.15);for(const y of [y0+1.0,y0+4.6])b.box(-6.6,y,DECK+2.7,12.4,.2,.22,'Wood','b98a5c');for(let i=0;i<13;i++)b.box(-12.4+i*.97,y0+2.8,DECK+2.9,.12,4.8,.16,'Wood','c99a6c')
 for(let i=0;i<15;i++){const x=-12.3+i*.84,y=y0+1+3.6*hash(i,5);F.clump(b,x,y,DECK+3.05,[.8,.9,.3],12,i+70,{size:.55,up:.7,least:-.4,droop:.3,tint:['dcecb0','eef8c4'][i%2]});if(i%2)F.clump(b,x+.2,y-.3,DECK+3.1,[.6,.6,.28],7,i+90,{mat:'Blossom',size:.46,up:.6,least:-.3,dark:.8,tint:['d9c8ff','b79cff','fff0ea'][i%3]})}
 for(const x of [-10.2,-6.6,-3])b.at(x,y0+2.6,DECK+.012,0,g=>S.desk(g,round(x)+11));for(const [x,y] of [[lx1-1.2,y0+1.1],[lx1-1.2,y1-1.2],[lx0+1.1,y1-1.2]])b.at(x,y,DECK,0,g=>{P.pot(g,0,0,0,1.1);F.cypress(g,3+round(x+20),2.6);g.solid(0,0,0,.9,.9,2)});for(const x of [-11,0])post(b,x,y1-.7,DECK,{light:true,range:8,power:1})
 b.at(lx1-.1,-12.6,0,-90,g=>{const q=P.open(0,1.9,DECK,9.0);P.surround(g,q,{sill:false,w:.3,proud:.14,y:.02});P.door(g,{...q},{y:.02});for(const s of [-1,1])P.sconce(g,s*1.6,DECK+2.1)})
 // The stair up to it, along the lodge, from the highest terrace.
 b.at(2.5,-7.7,0,90,g=>P.stairs(g,0,0,G,2.0,DECK-G,7.8,{under:G}));b.box(-6.6,-7.75,0,2.6,2.1,DECK-.02,'Ashlar','f3e2bd',{skip:'b',chamfer:0});b.box(-6.6,-7.75,DECK-.02,2.7,2.2,.03,'Paving','ffffff',{chamfer:0});b.box(-6.6,-7.75,DECK-.36,2.8,2.3,.28,'Trim',T.trim);b.solid(-6.6,-7.75,0,2.6,2.2,DECK)
 P.balustrade(b,[2.4,-6.8,G],[-5.3,-6.8,DECK],{h:.8,step:.34,pier:2.6,solid:false});P.balustrade(b,[-5.3,-6.8,DECK],[-7.8,-6.8,DECK],{h:.8,step:.34,pier:3});P.balustrade(b,[-7.8,-6.8,DECK],[-7.8,-8.8,DECK],{h:.8,step:.34,pier:3});for(let i=0;i<7;i++)b.solid(2.4-(i+.5)*7.7/7,-6.8,G+(i+.2)*(DECK-G)/7,1.1,.26,1.5)
 // The tower. Its upper room is a way through, from the skywalk to the balcony.
 const x0=TOWER-3,x1=TOWER+3,ys=11.4,yn=20.6,H=14.2,pass=P.open(3,2.3,SKY,SKY+1.9)
 around(b,[[x0,ys],[x1,ys],[x1,yn],[x0,yn]],(g,l,i)=>{
  const lo=i===1?[]:i===0?[P.open(l/2,1.8,0,2.2)]:rows(l,[[1.1,2.9,1.5]],3.4,.5),hi=i%2?rows(l,[[SKY+1.1,8.2,1.3]],2.7,.6):[pass],up=rows(l,[[10.9,12.2,1.3]],2.4,.5)
  P.wall(g,0,l,0,SKY-.2,lo,{t:.4});P.wall(g,0,l,SKY-.2,9.9,hi,{t:.45,back:true});P.wall(g,0,l,9.9,H,up,{t:.4});P.band(g,[[0,0,9.8],[l,0,9.8]],.14,.28,T.trim,'Trim',false)
  for(const k of lo)if(k.sill)P.window(g,k,{frame});else{P.surround(g,k,{sill:false,w:.3});P.door(g,k)}for(const k of up)P.window(g,k,{frame,surround:{w:.2,proud:.08}})
  for(const k of hi)if(i%2){P.window(g,k,{frame,mat:'Stained',both:true,y:.2})}else{P.surround(g,k,{sill:false,w:.34,proud:.14});g.at(0,.45,0,180,e=>P.surround(e,{...k,x:-k.x},{sill:false,w:.24,proud:.08}));for(const s of [-1,1])P.sconce(g,k.x+s*1.75,SKY+2.0)}
  P.plinth(g,[[0,0,0],[l,0,0]],.8,.14,'ecd6ac',false)
  if(i%2)g.solid(l/2,.2,0,l,.5,H);else for(const s of [-1,1])g.solid(l/2+s*(l/4+.6),.2,SKY,l/2-1.2,.5,H-SKY)})
 const box=P.rectPath(x0,ys,x1,yn,0);P.band(b,box.map(p=>[p[0],p[1],SKY-.45]),.16,.36);P.crown(b,box.map(p=>[p[0],p[1],H-.5]),1.0);for(const [x,sx] of [[x0,-1],[x1,1]])for(const [y,sy] of [[ys,-1],[yn,1]])P.quoins(b,x,y,.8,H-1.5,sx,sy)
 b.face([[x0,ys,SKY+.01],[x1,ys,SKY+.01],[x1,yn,SKY+.01],[x0,yn,SKY+.01]],'Paving','ffffff');b.face([[x0,yn,9.8],[x1,yn,9.8],[x1,ys,9.8],[x0,ys,9.8]],'Wood','d9a878');P.hanging(b,TOWER,(ys+yn)/2,9.8,.7,.3,{range:9,power:1.6});b.solid(TOWER,(ys+yn)/2,0,6,yn-ys,SKY)
 b.at(TOWER,(ys+yn)/2,0,0,g=>{P.hip(g,6,yn-ys,[[0,0],[1.1,.85],[3.55,5.4]],'Slate',tint,{over:.6,z:H+.3,trim:'Seam',ridgeTint:tint});for(const s of [-1,1])P.finial(g,0,s*1.3,H+5.85,1.0)})
 // The balcony on its two arches, and the stair down to a terrace.
 const yb=9.2,A=[P.open(1.6,2.1,0,3.2),P.open(4.4,2.1,0,3.2)],g0=terrace(2),run=7.6
 b.at(x0,yb,0,0,g=>{P.wall(g,0,6,0,SKY,A,{t:.4,back:true});for(const k of A)P.surround(g,k,{sill:false,w:.24,feet:false});P.crown(g,[[0,0,SKY-.45],[6,0,SKY-.45]],.7,{closed:false})});b.at(x0,ys,0,-90,g=>{const k=P.open(1.1,1.4,0,3.2);P.wall(g,0,ys-yb,0,SKY,[k],{t:.4,back:true});P.crown(g,[[0,0,SKY-.45],[ys-yb,0,SKY-.45]],.7,{closed:false})})
 b.face([[x0,yb,SKY+.012],[x1,yb,SKY+.012],[x1,ys,SKY+.012],[x0,ys,SKY+.012]],'Paving','ffffff');b.face([[x0,ys,SKY-.5],[x1,ys,SKY-.5],[x1,yb,SKY-.5],[x0,yb,SKY-.5]],'Ashlar','e8d6b2');b.solid(TOWER,(yb+ys)/2,SKY-.5,6,ys-yb,.5);for(const x of [x0+.3,TOWER,x1-.3])b.solid(x,yb+.2,0,.7,.5,SKY-.5)
 P.balustrade(b,[x0+.15,yb+.15,SKY],[x1,yb+.15,SKY],{step:.34,pier:3});P.balustrade(b,[x0+.15,yb+.3,SKY],[x0+.15,ys,SKY],{step:.34,pier:3})
 b.at(x1+run,10.3,g0,90,g=>P.stairs(g,0,0,0,2.2,SKY-g0,run,{under:g0}));P.balustrade(b,[x1+run-.1,yb+.13,g0],[x1,yb+.13,SKY],{step:.34,pier:3.1});post(b,x1+run+.25,yb+.15,g0,{light:true,range:7,power:1})
 // The terraces: a broad stair in the middle of each, planters at its edge, desks, and a small tree on either side.
 const t0=-8.7
 for(let i=0;i<4;i++){const a=T0[i],c=T0[i+1],z=terrace(i),top=i===0?yb:11.5,s0=i===3?-6.7:t0,ym=(t0+top)/2
  b.box((a+c)/2,ym,0,c-a,top-t0,z,'Ashlar','f8e6c2',{skip:'b'});b.box(a+.14,ym,z-.16,.5,top-t0,.18,'Trim',T.trim,{skip:'b'});b.face([[a+.36,t0,z+.012],[c,t0,z+.012],[c,top,z+.012],[a+.36,top,z+.012]],'Paving','ffffff');b.solid((a+c)/2,ym,0,c-a,top-t0,z)
  b.at(a-1.35,lib.door,z-.75,-90,g=>P.stairs(g,0,0,0,4.6,.75,1.35));for(const s of [-1,1]){b.box(a-.68,lib.door+s*2.5,z-.75,1.36,.4,.95,'Trim','f3deb6',{skip:'b'});post(b,a+.2,lib.door+s*2.5,z,{light:i!==1,range:7,power:.9});b.solid(a-.68,lib.door+s*2.5,z-.75,1.36,.4,1)}
  for(const [u,v,k] of [[i>=2?-6.4:t0+.2,-2.2,1],[4.6,i===0||i===3?8.8:8.8,2]]){b.box(a+.62,(u+v)/2,z,.72,v-u,.42,'Trim','f3deb6',{skip:'b'});b.box(a+.62,(u+v)/2,z+.40,.56,v-u-.16,.04,'Foliage','3d2a1a',{skip:'b'});for(let m=0,q=round((v-u)/.55);m<q;m++){const y=u+.3+(v-u-.6)*m/max(1,q-1);m%3===1?F.blooms(b,a+.55,y,z+.42,.42,i*31+m+k*7,['b88cf0','f2a3cf','9db4ff'][(m+i)%3]):F.clump(b,a+.6,y,z+.58,[.34,.36,.28],9,i*17+m+k*40,{size:.42,up:.7,least:-.2,tint:'dcecb0'})}b.solid(a+.62,(u+v)/2,z,.72,v-u,.7)}
  if(i<3)for(const y of [-4.4,6.4])b.at(a+3.2,y,z+.012,90,g=>S.desk(g,i*2+round(y)));if(i===1||i===2){const y=i===1?8.0:-2.0;b.at(a+3.9,y,z,0,g=>{g.lathe([[.85,0],[.85,.5],[.95,.55],[.95,.66],[.7,.66],[.7,.55],[0,.55]],20,'Trim',T.trim,{crease:35});F.tree(g,i*7,{kind:i===1?'lilac':'olive',h:4.4,wide:1});g.solid(0,0,0,1.7,1.7,.7);g.solid(0,0,0,.5,.5,3)})}}
 // The forecourt: a still pool on either side of the way in, and a low rail toward the Rain Court.
 for(const s of [-1,1]){const y=lib.door+s*6.4;V.pool(b,-20.2,y,1.9);for(let i=0;i<5;i++)V.lily(b,-20.2+1.2*cos(i*1.4+s),y+1.2*sin(i*1.4+s),.31,.24+.08*(i%3),i*70,'6f9c48');b.at(-20.2,y,0,0,g=>{g.lathe([[.5,0],[.42,.4],[.2,.6],[.16,1.1],[.42,1.3],[.46,1.42],[0,1.44]],20,'Trim',T.trim,{crease:40});S.openbook&&g.at(0,0,1.75,30*s,q=>S.openbook(q,s+3,.1),3.2)});b.light(-20.2,y,1.9,{range:7,power:.9,color:'a8d8ff'})}
 for(const [u,v] of [[-8.4,-1.8],[4.2,9.0]])P.balustrade(b,[-24.2,u,0],[-24.2,v,0],{step:.4,pier:2.8});for(const y of [-1.5,3.9])post(b,-24.2,y,0,{light:false});for(const y of [-2.6,5.0])b.at(-18.6,y,0,0,g=>{P.pot(g,0,0,0,1.3);F.cypress(g,3+round(y),3.4);g.solid(0,0,0,1,1,2)})
}
// The library in the long range: a nave under an open roof, stacks and nooks below two tiers of galleries, and books all the way up.
function library(b){
 const {x:X,G,U,V:Z,e,w,y0,y1,s:ys,t:yt,n:yn,bays,h,door}=lib,tint=T.archive,flat=(x0,y0,x1,y1,z,mat,t,down)=>{const f=[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]];b.face(down?f.reverse():f,mat,t)},put=(x,y,z,a,f,...r)=>b.at(x,y,z,a,g=>f(g,...r))
 b.shade=(p,n)=>(n[2]<-.4?.86:1)-.12*Math.exp(-max(0,p[2]-G)/.7)
 flat(X-w,y0,X+w,y1,G+.013,'Marble','fff4e0');b.solid(X,(y0+y1)/2,0,2*w+.6,y1-y0+.4,G)
 const rug=(x,y,w,d,z=G+.003,c='2f5f9e')=>{b.box(x,y,z+.014,w,d,.012,'Cloth',c,{skip:'b'});b.box(x,y,z+.022,w-.22,d-.22,.01,'Cloth','e8c878',{skip:'b'});b.box(x,y,z+.030,w-.32,d-.32,.01,'Cloth',c,{skip:'b'})}
 rug(X,-5.2,3.4,8.6);rug(X,9.4,3.4,11.8);P.disc(b,X,door,G+.022,2.05,2.2,'Gilt','ffffff',56);P.star(b,X,door,G+.024,1.95,{hi:'3f78b8',lo:'24508c'})
 // The galleries: along both sides and across the north end, one over the other. The upper one begins where its stairs come up.
 const deck=(x0,a,x1,c,z)=>{flat(x0,a,x1,c,z+.01,'Wood','f0cda6');flat(x0,a,x1,c,z-.25,'Wood','e2bd92',true);b.solid((x0+x1)/2,(a+c)/2,z-.25,x1-x0,c-a,.25)}
 const edge=(p,q,z)=>{const m=[(p[0]+q[0])/2,(p[1]+q[1])/2],v=p[0]===q[0];b.box(...m,z-.42,v?.3:abs(q[0]-p[0])+.3,v?abs(q[1]-p[1])+.3:.3,.46,'Trim',T.trim,{chamfer:.03});b.box(...m,z-.30,v?.34:abs(q[0]-p[0])+.34,v?abs(q[1]-p[1])+.34:.34,.06,'Gold','ffffff',{chamfer:.01});P.balustrade(b,[...p,z+.04],[...q,z+.04],{h:.78,step:.3,pier:3.4})}
 for(const [z,from,foot] of [[U,ys,G],[Z,yt,U]]){
  for(const s of [-1,1]){deck(s>0?X+e:X-w,from,s>0?X+w:X-e,y1,z);edge([X+s*e,from+.02],[X+s*e,yn],z);b.box(X+s*(e+w)/2,from+.05,z-.42,w-e,.2,.42,'Trim',T.trim);const i=X+s*(e+.02),o=X+s*(w-1.62);P.balustrade(b,[min(i,o),from+.1,z+.04],[max(i,o),from+.1,z+.04],{h:.78,step:.3,pier:3})
   for(const y of [from+.15,...bays.map(y=>y+1.7).filter(y=>y>from+1.2&&y<yn-1),yn])P.column(b,X+s*e,y,foot,z-.42-foot,z===U?.18:.14);for(const y of bays.map(y=>y+1.7).filter(y=>y>from+.6&&y<y1-.5))b.box(X+s*(e+w)/2,y,z-.45,w-e,.2,.2,'Wood','b98a5c',{skip:'t'})
   // A stair to it, along the outer wall.
   const x=X+s*(w-.82),x1=X+s*(w-1.62),run=5.7,a=from-run;P.stairs(b,x,a,foot,1.5,z-foot,run,{under:foot===G?.3:.0,tint:'f4d4ae',mat:'Wood',side:'Wood',sideTint:'c99a6c'});P.balustrade(b,[x1,a+.15,foot],[x1,from-.05,z-.05],{h:.78,step:.3,pier:2.7,solid:false});for(let i=0;i<7;i++)b.solid(x1,a+.4+i*.8,foot+i*(z-foot)/7,.2,.82,1.35);P.lamp(b,x1,a-.02,foot+1.02,.16,{light:false});b.box(x1,a-.02,foot,.3,.3,1.02,'Trim',T.trim,{skip:'b',chamfer:.03})}
  deck(X-e,yn,X+e,y1,z);edge([X-e,yn],[X+e,yn],z)}
 // The open roof: boards between the rafters, glass where the skylights are, and arches of green iron that end in gilt rings.
 const zw=h-.35,k=.88,xc=1.1,zc=zw+(w-xc)*k,S0=u=>zw+(w-u)*k
 for(const s of [-1,1]){const q=[[X+s*w,y0,zw],[X+s*w,y1,zw],[X+s*xc,y1,zc],[X+s*xc,y0,zc]];b.face(s>0?q.slice().reverse():q,'Wood','e8c398')
  for(const [a,c] of [[-15.2,-4.6],[-2.4,8.2]]){const n=7;for(let i=0;i<n;i++){const u=lerp(a,c,i/n)+.07,v=lerp(a,c,(i+1)/n)-.07,f=[[X+s*4.6,u,S0(4.6)-.05],[X+s*4.6,v,S0(4.6)-.05],[X+s*1.5,v,S0(1.5)-.05],[X+s*1.5,u,S0(1.5)-.05]];b.face(s>0?f.slice().reverse():f,'GlowTeal','ffffff')}
   for(let i=0;i<=n;i++){const y=lerp(a,c,i/n);b.bar([X+s*4.65,y,S0(4.65)-.06],[X+s*1.45,y,S0(1.45)-.06],.14,.12,'Iron',frame)}for(const u of [1.45,3.05,4.65])b.bar([X+s*u,a,S0(u)-.06],[X+s*u,c,S0(u)-.06],.12,.12,'Iron',frame)}
  b.box(X+s*(w-.12),(y0+y1)/2,zw-.22,.24,y1-y0,.3,'Trim',T.trim,{skip:'ns'})}
 flat(X-xc,y0,X+xc,y1,zc,'Wood','e8c398',true)
 for(const [y,d] of [[y0,1],[y1,-1]]){const f=[[X-w,y,zw-.2],[X+w,y,zw-.2],[X+w,y,zw],[X+xc,y,zc],[X-xc,y,zc],[X-w,y,zw]].map(p=>[p[0],p[1]+d*.015,p[2]]);b.face(d>0?f.slice().reverse():f,'Trim','fff1d6')}
 for(const y of bays.map(y=>y+1.7).slice(0,10)){for(const s of [-1,1]){b.bar([X+s*(w-.05),y,zw-.12],[X+s*xc,y,zc-.12],.26,.28,'Wood','a87850');b.hoop([X+s*3.3,y,S0(3.3)-1.1],.38,.05,[1,0,0],[0,0,1],'Gold','ffffff',24,6)
   F.tube(b,Array.from({length:11},(_,i)=>{const a=PI/2*i/10;return [X+s*(w-.1)*cos(a),y,11.6+4.9*sin(a)]}),Array(11).fill(.085),8,frame,'Iron');b.box(X+s*(w-.12),y,11.3,.26,.36,.36,'Trim',T.trim,{chamfer:.04})}
  b.box(X,y,zc-.28,2*xc+.2,.26,.28,'Wood','a87850',{skip:'t'});b.ball(X,y,16.4,.15,'Gold','ffffff',12,8)}
 for(const y of [-10.4,-5,7.2,13.6])P.hanging(b,X,y,16.3,6.4,.4,{range:14,power:1.2});for(const s of [-1,1])for(const [z,list] of [[U,[-3.9,2.9,9.7,18]],[Z,[4.6,11.4]]])for(const y of list)P.hanging(b,X+s*(e+w)/2,y,z-.25,.6,.18,{range:6.5,power:.6,light:!(s<0&&y===2.9)})
 // The great orrery over the crossing, and the books that go round it by themselves.
 b.bar([X,door,zc],[X,door,12.6],.05,.05,'Brass','ffffff');P.armillary(b,X,door,10.8,1.7)
 for(let i=0;i<44;i++){const a=i*2.399963,r=2.4+.9*hash(i,3),z=7.6+6.6*hash(i,7),t=hash(i,11);b.at(X+r*cos(a),door+r*sin(a),z,a*D+90+40*(t-.5),g=>g.life(q=>S.openbook(q,i,.35*(t-.3))))}
 // Tables down the nave, each with six chairs; the keeper's counter at the north, the fireside corner at the south.
 for(const y of [-7.6,-4.4,-2.0,5.2,8.2,11.2])for(const c of [-.95,.95]){put(X+c*.0,y,G,0,S.study);break}
 for(const y of [-7.6,-4.4,-2.0,5.2,8.2,11.2])for(const s of [-1,1])for(const d of [-.62,0,.62])b.at(X+s*.66,y+d,G,s*90,S.chair)
 put(X,17.4,G,180,S.counter);for(const s of [-1,0,1])put(X+s*1.75,19.75,G,0,S.bookcase,71+s);for(const s of [-1,1])put(X+s*2.4,15.6,G,0,S.potplant,1);put(X-1.6,-15.4,G,0,S.globe);put(X+1.6,-15.4,G,0,S.potplant,2);rug(X,-12.6,4.2,4.4,G+.003,'8e5a2a');put(X,-14.2,G,180,S.sofa,tint);put(X,-12.6,G,90,S.lowtable);for(const s of [-1,1])put(X+s*1.6,-12.4,G,s*-90,S.armchair,tint)
 // Nooks by the windows of the east, on each floor.
 for(const y of [-3.6,3.2,10.0,16.8]){put(X+w-.85,y+.6,G,-35,S.armchair,tint);put(X+w-.85,y-.6,G,-145,S.armchair,'c8913a');put(X+w-1.5,y,G,90,S.lowtable)}for(const y of [-.2,6.6,13.4])put(X+w-1.2,y,G,90,S.desk,round(y)+4);for(const y of [-3.7,5.8,8.9])put(X-w+1.2,y,G,90,S.desk,round(y)+5)
 for(const [s,y,z] of [[1,6.6,U],[1,13.4,U],[-1,6.2,U],[-1,12.6,U],[1,6.6,Z],[-1,9.6,Z],[1,15,Z]])put(X+s*(w-.7),y,z,-s*90,S.armchair,y>9?tint:'c8913a');for(const z of [U,Z]){put(X-1.4,18.8,z,0,S.globe);put(X+1.2,18.9,z,0,S.desk,round(z))}for(const s of [-1,1])P.banner(b,X+s*(w-1.2),y0+.02,12.2,1.1,3.4,{off:.12,still:true})
}
module.exports={archive,library,lib,SKY,TOWER}
