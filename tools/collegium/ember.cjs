// The Ember Wing. A tall wing of two storeys comes down the west and turns, by an open gallery in two floors, into an arm
// that runs east; a lower wing stands against its foot in the south, and a low range closes a small court behind the arm.
// Between arm and south wing lies the great ring for duels, open to the Rain Court. A fire that never goes out burns in a
// lantern over the corner. Drawn about its own origin, its ground at 0.
const P=require('./parts.cjs'),F=require('./flora.cjs'),R=require('./terrain.cjs'),S=require('./furnish.cjs'),B=require('./buildings.cjs'),{theme:T}=require('./materials.cjs')
const {lerp,hash,PI,TAU}=require('./core.cjs'),{sin,cos,abs,max,min,round,ceil,hypot,atan2,sqrt,sign}=Math
const D=180/PI,frame='2c6f62',{grounded,rows,wing,chimney,pediment,oculus}=B
// The measures: where the tall wing's middle line runs, the floors and the eaves; from that line inwards the rooms' wall,
// the columns' line and the edge of the court.
const E=21,yA=9.5,xS=-17,rc=7,SY=-21,n=3,G=.9,U=5.2,h=9.6,OUT=4,WALL=-1.2,EDGE=-4.2,M=n+2
// The south wing, lower than the rest; the ring; the range that closes a court of its own in the north, and its links.
const yD=-17.8,hD=6.0,DN=yD+3.2,X0=-12.4,X1=17,RING=[2,-4.9,8.4],yB=22.2,hB=5.6,BW=-15.8,BE=20.4,LW=-13,LE=17.4
// The line of the tall wing, `s` outside its middle: from the east end of the north arm, round the corner, to the south.
const line=[[E,yA],...Array.from({length:n+1},(_,i)=>{const a=PI/2+PI/2*i/n;return [xS+rc+rc*cos(a),yA-rc+rc*sin(a)]}),[xS,SY]]
const bow=s=>line.map((p,i)=>{const q=k=>{const a=line[k],c=line[k+1],l=hypot(c[0]-a[0],c[1]-a[1]);return [(c[1]-a[1])/l,(a[0]-c[0])/l]},u=i?q(i-1):q(i),v=i<M?q(i):u,k=1/(1+u[0]*v[0]+u[1]*v[1]);return [p[0]+(u[0]+v[0])*s*k,p[1]+(u[1]+v[1])*s*k]})
const edges=(b,s,fn)=>{const p=bow(s);for(let i=0;i<M;i++){const a=p[i+1],c=p[i],l=hypot(a[0]-c[0],a[1]-c[1]);b.at(a[0],a[1],0,atan2(c[1]-a[1],c[0]-a[0])*D,g=>fn(g,l,i))}}
const baysOf=i=>i===0?9:i===M-1?7:1,shut=(i,j)=>i===M-1&&j<2 // where the south wing stands against the gallery
const strip=(b,s,e,z,mat,tint,down)=>{const p=bow(s),q=bow(e);for(let i=0;i<M;i++){const f=[[...q[i],z],[...p[i],z],[...p[i+1],z],[...q[i+1],z]];b.face(down?f.reverse():f,mat,tint)}}
// What stops a walker at a wall: all of it but the openings that are walked through.
const stop=(g,x0,x1,z0,z1,list=[],y=.2,t=.4)=>{let at=x0;for(const q of list.filter(q=>q.void||q.door==='hung').sort((a,c)=>a.x-c.x)){const l=q.x-q.w/2,e=q.x+q.w/2;if(l-at>.05)g.solid((at+l)/2,y,z0,l-at,t,z1-z0);const k=P.top(q);if(z1-k>.05)g.solid(q.x,y,k,q.w,t,z1-k);if(q.sill-z0>.05)g.solid(q.x,y,z0,q.w,t,q.sill-z0);at=e}if(x1-at>.05)g.solid((at+x1)/2,y,z0,x1-at,t,z1-z0)}
const south=M-1,room={back:true,inner:'Trim',innerTint:'fff1d6'},glass={frame,mat:'Stained',both:true,y:.2}

function ember(b,o={}){
 grounded(b);const two=[[1.5,3.4,1.5],[6.2,7.7,1.3]]
 wing(b,bow(-.1),4.1,h,{roof:3.7,tint:T.ember,list:two,bay:3.6,band:5.1,curve:.4,pil:false,ends:false,skin:room,glaze:{mat:'Stained',both:true,y:.2},seen:s=>s==='r',
  openings:(s,i,l)=>{if(s!=='r'||i&&i!==south)return null;const q=rows(l,[[1.4,3.5,2.0],[6.1,7.6,1.7]],4.3);if(i)return q
   // To the court in the north: a door, and no window where the closing range's links stand.
   const x=p=>E-p,hid=p=>[LW,LE].some(c=>abs(x(p)-c)<3.9)||x(p)<BW+2;return [...q.filter(k=>k.sill>5||!hid(k.x)&&abs(x(k.x)-2)>2.4),P.open(E-2,1.8,G,3.3,{door:'hung'})]},
  dress:(g,s,i,l)=>{if(s==='r'){P.pilaster(g,.02,.8,h-1.3,.62,.2);if(i&&i<south&&i%2===1)F.ivy(g,l*.1,0,.2,1.7,5.4,i*5,{climb:true});if(i===south)P.pilaster(g,l-.35,.8,h-1.3,.6,.2)}}})
 // The two ends of the arms: the gallery's arch below, its balcony's above, and the rooms' lights.
 for(const s of [-1,1]){const l=OUT-EDGE,flip=x=>s>0?x:l-x,at=s>0?[E,yA+EDGE,0,90]:[xS-OUT,SY,0,0]
  b.at(...at,g=>{const lo=[P.open(flip(1.5),1.7,G,3.4,{void:true}),P.open(flip(5.8),2.0,1.5,3.4)],hi=[P.open(flip(1.5),1.7,U,7.6,{void:true}),P.open(flip(5.8),1.7,6.2,7.6)],cut=l-3.3
   // The south gable has one tall light through both floors.
   if(s<0){lo[1]=P.open(flip(5.6),2.9,1.5,6.3);hi.pop();P.wall(g,0,cut,0,h,[lo[1]],{t:.4,...room})}
   P.wall(g,s<0?cut:0,l,0,5.1,s<0?[lo[0]]:lo,{t:.4,...room});P.wall(g,s<0?cut:0,l,5.1,h,hi,{t:.4,...room});P.band(g,[[s<0?cut:0,0,5.0],[l,0,5.0]],.13,.24,T.trim,'Trim',false);P.crown(g,[[0,0,h-.5],[l,0,h-.5]],.85,{closed:false,step:.6});P.plinth(g,s>0?[[2.4,0,0],[l,0,0]]:[[0,0,0],[l-2.4,0,0]],.8,.14,'ecd6ac',false)
   for(const q of [...lo,...hi])if(q.void){P.surround(g,q,{sill:false,w:.28});g.at(0,.4,0,180,k=>P.surround(k,{...q,x:-q.x},{sill:false,w:.2,proud:.06}))}else P.window(g,q,{...glass,surround:{w:.3,proud:.12}})
   stop(g,0,l,0,h,[lo[0]]);g.at(flip(1.5),-1.5,0,0,k=>P.stairs(k,0,0,0,2.0,G,1.5))
   g.box(flip(1.5),-.55,U-.22,2.6,1.1,.22,'Trim',T.trim);for(const e of [-.85,.85])g.box(flip(1.5)+e,-.4,U-.75,.22,.75,.55,'Trim',T.trim,{chamfer:.05});g.solid(flip(1.5),-.55,U-.22,2.6,1.1,.22);P.balustrade(g,[flip(1.5)-1.15,-.95,U],[flip(1.5)+1.15,-.95,U],{h:.8,step:.3,pier:3});for(const e of [-1.15,1.15])g.solid(flip(1.5)+e,-.5,U,.2,.9,1.2)})}
 for(const at of [[E,yA-.1,0,90],[xS+.1,SY,0,0]])b.at(...at,g=>{oculus(g,h+1.45,.55);P.finial(g,0,.1,h+3.85,.8)})
 for(const y of [-3,-14])b.at(xS-OUT-.06,y,0,-90,g=>pediment(g,4.3,h+.1,2.1,4,'Barrel',T.ember,{finial:false}))
 for(const [x,y] of [[-5,yA+2.3],[13,yA+2.3],[xS-2.3,-8.5]])chimney(b,x,y,h+1.4,2.7,1.2)
 // The rooms' wall: arches that lead in, and lights between them, on both floors.
 edges(b,WALL,(g,l,i)=>{
  const arm=i===0||i===south,bays=baysOf(i),w=l/bays,lo=[],hi=[]
  for(let k=0;k<bays;k++){const x=(k+.5)*w,way=arm?k===1||k===4||k===7:i===2;lo.push(way?P.open(x,1.6,G,3.2,{void:true}):P.open(x,1.4,G+.8,3.2));hi.push(way?P.open(x,1.5,U,7.5,{void:true}):P.open(x,1.2,U+.9,7.5))}
  P.wall(g,0,l,0,U-.3,lo,{t:.35,...room});P.wall(g,0,l,U-.3,h-.4,hi,{t:.35,...room})
  for(const q of [...lo,...hi])if(q.void){P.surround(g,q,{sill:false,w:.24});g.at(0,.35,0,180,k=>P.surround(k,{...q,x:-q.x},{sill:false,w:.18,proud:.06}))}else P.window(g,q,{...glass,across:2,up:2,surround:{w:.2,proud:.08}})
  stop(g,0,l,0,U-.3,lo,.17,.35);stop(g,0,l,U-.3,h,hi,.17,.35)
  if(!arm&&i%2===1)P.sconce(g,0,G+2.1,{light:false});if(arm)for(let k=1;k<bays;k+=2)P.sconce(g,k*w,G+2.1,{light:false})
 })
 // Floors and ceilings of the rooms and of the two galleries, and what carries them.
 strip(b,OUT-.35,WALL+.3,G+.01,'Wood','f0cda6');strip(b,OUT-.35,WALL+.3,U-.31,'Wood','e2bd92',true);strip(b,OUT-.35,WALL+.3,U+.01,'Wood','f4d4ae');strip(b,OUT-.35,WALL+.3,h-.4,'Wood','e2bd92',true)
 strip(b,WALL,EDGE-.3,G,'Paving','ffeccb');strip(b,WALL,EDGE+.2,U-.32,'Wood','d9a878',true);strip(b,WALL,EDGE-.05,U+.012,'Paving','ffe9c8');strip(b,WALL,EDGE+.2,h-.55,'Wood','d9a878',true)
 edges(b,EDGE,(g,l,i)=>{const k=i===0||i===south?1:4.2;g.solid(l/2,(OUT-EDGE)/2-.15,0,l*k,OUT-EDGE+.3,G);g.solid(l/2,(OUT-EDGE)/2,U-.3,l*k,OUT-EDGE,.31)})
 // The columns, floor by floor, with the crimson hung between them.
 edges(b,EDGE,(g,l,i)=>{
  const arm=i===0||i===south,k=baysOf(i),w=l/k
  P.wall(g,-.01,l+.01,U-.95,U,[],{t:.4,back:true});g.face([[0,.4,U-.95],[l,.4,U-.95],[l,0,U-.95],[0,0,U-.95]],'Trim','e9d3a6');P.crown(g,[[0,0,U-.5],[l,0,U-.5]],.8,{closed:false,step:.6})
  P.wall(g,-.01,l+.01,h-1.0,h,[],{t:.4,back:true});g.face([[0,.4,h-1.0],[l,.4,h-1.0],[l,0,h-1.0],[0,0,h-1.0]],'Trim','e9d3a6');P.crown(g,[[0,0,h-.5],[l,0,h-.5]],.85,{closed:false,step:.6})
  // The rail of the upper gallery; the stairs come up where it stops.
  const away=i===0?[7.5-bow(EDGE)[1][0],9.85-bow(EDGE)[1][0]]:null;for(const [u,v] of away?[[0,away[0]],[away[1],l]]:[[i===south?2*w:0,l]])P.balustrade(g,[u,.2,U],[v,.2,U],{h:.78,step:.3,pier:3.1,ends:arm})
  for(let j=0;j<=k;j++){if(j===k&&i>0)continue;if(shut(i,j)){if(!j){P.wall(g,0,2*w,G,U-.9,[],{t:.4,...room});P.wall(g,0,2*w,U,h-.9,[],{t:.4,...room});g.solid(w,.2,G,2*w,.4,h-G)}continue}P.column(g,j*w,.2,G,U-.95-G,.2);P.column(g,j*w,.2,U,h-1.0-U,.15);g.solid(j*w,.2,G,.5,.5,U-G);g.solid(j*w,.2,U,.4,.4,h-U)
   if(j<k){for(const [z,d,tint] of [[U-.95,.85,'a52c3a'],[h-1.0,.62,'8e2431']]){const f=t=>[j*w+w*(.06+.88*t),.1+.12*sin(t*17),z-.08-d*sin(PI*t)**.8];for(let m=0;m<8;m++){const u=f(m/8),v=f((m+1)/8);g.sheet([u,v,[v[0],v[1],z],[u[0],u[1],z]],'Cloth',m%2?'8e2431':tint)}for(const t of [.06,.94]){g.ball(j*w+w*t,.1,z-.18,.09,'Gold','ffffff',8,5);g.bar([j*w+w*t,.1,z-.25],[j*w+w*t,.1,z-.65],.05,.05,'Cloth','8e2431')}}
    if((i+j)%2===0){P.hanging(g,(j+.5)*w,1.5,U-.35,.5,.2,{light:(i+j)%4===0,range:8,power:1.0});P.hanging(g,(j+.5)*w,1.5,h-.55,.7,.18,{light:(i+j)%8===0,range:8,power:.9})}}}
 })
 // Walls across the rooms, where the arms meet the bow, each with an arch.
 for(const at of [[xS+rc,yA+WALL+.3,0,90],[xS-OUT+.35,yA-rc,0,0]])b.at(...at,g=>{const l=OUT-WALL-.65;for(const [z0,z1,f] of [[G,U-.3,G],[U,h-.4,U]]){const q=[P.open(l/2,1.7,f,f+2.1,{void:true})];P.wall(g,0,l,z0,z1,q,{t:.3,y:-.15,mat:'Trim',tint:'fff1d6',...room});for(const e of [0,180])g.at(0,e?.15:-.15,0,e,k=>P.surround(k,{...q[0],x:e?-l/2:l/2},{sill:false,w:.2,proud:.06}));stop(g,0,l,z0,z1,q,0,.3)}})
 // The court: its floor, and the steps up to the gallery.
 const floor=[...bow(EDGE-.3).slice(0,-1),[xS-EDGE+.3,DN],[E+3,DN],[E+3,yA+EDGE-.3]]
 b.face(floor.map(p=>[...p,.07]),'Paving','ffffff');edges(b,EDGE,(g,l,i)=>{g.face([[0,-.3,.07],[l,-.3,.07],[l,-.3,G],[0,-.3,G]],'Trim','f8e4bd');g.face([[0,-.3,G],[l,-.3,G],[l,0,G],[0,0,G]],'Trim','f8e4bd');P.band(g,[[0,-.3,G-.2],[l,-.3,G-.2]],.08,.2,T.trim,'Trim',false)})
 for(const [x,y,a] of [[-5.5,yA+EDGE-.3,0],[3,yA+EDGE-.3,0],[xS-EDGE+.3,-2.6,90],[xS-EDGE+.3,-9.6,90]])b.at(x,y,0,a,g=>P.stairs(g,0,-1.6,.07,2.6,G-.07,1.6))
 // The stair to the upper gallery: along the north arm, out in the court, with a landing at its head.
 {const y=yA+EDGE-1.15,x0=19.45,run=9.6,x1=x0-run,xl=x1-1.15
  b.at(x0,y,0,90,g=>P.stairs(g,0,0,.07,2.0,U-.07,run,{under:.07}))
  b.box(xl,y,.0,2.3,2.0,U-.02,'Ashlar','f3e2bd',{skip:'b',chamfer:0});b.box(xl,y,U-.02,2.36,2.06,.03,'Paving','ffffff',{chamfer:0});b.box(xl,y,U-.34,2.5,2.2,.26,'Trim',T.trim);b.solid(xl,y,0,2.3,2.2,U)
  b.at(xl,y-1.0,0,0,g=>{const q=P.open(0,1.2,.07,2.6);g.face([[-.6,-.02,.07],[.6,-.02,.07],...Array.from({length:13},(_,i)=>{const a=PI*i/12;return [.6*cos(a),-.02,2.6+.6*sin(a)]})],'Wood','7a4a34');P.surround(g,q,{w:.22,sill:false})})
  const e=y-.92;P.balustrade(b,[x0-.1,e,.1],[x1,e,U],{h:.8,step:.3,pier:2.4,solid:false});P.balustrade(b,[x1,e,U],[x1-2.2,e,U],{h:.8,step:.3,pier:3});P.balustrade(b,[x1-2.2,e,U],[x1-2.2,yA+EDGE,U],{h:.8,step:.3,pier:3})
  for(let i=0;i<8;i++)b.solid(x0-(i+.5)*run/8,e,(i+.2)*U/8,run/8,.25,1.5);P.lamp(b,x0+.1,e,.95,.2,{light:true,range:8,power:1})}
 // One great ring for the duels, as wide as the court lets it be; `circles` are the three for pairs that can lie in it.
 // Its floor is cut stone: courses of wedges with open joints about a boss in relief, a band of enamel between two gilt
 // hoops, and a broad kerb. Nothing stands higher than a sole.
 {const [x,y,q]=RING,z=.22,k=q/6.28;b.at(x,y,.07,0,g=>g.lathe([[q+.45,0],[q+.45,.06],[q+.07,.06],[q+.07,.10],[q,z-.07]],96,'Trim',T.trim));P.disc(b,x,y,z-.05,0,q,'Ashlar','a88a68',96)
  const tints=['ffe3bd','f6d4aa','ffeccd','eecba0','fbdcb4'];let no=0
  for(const [r0,r1,n,shift,mat,up] of [[1.78,2.95,14,0,'Paving',0],[2.95,4.25,20,.5,'Paving',0],[4.25,5.45,28,.25,'Paving',0],[5.45,6.45,36,.5,'Paving',0],[7.42,q,36,0,'Ashlar',.012]])for(let i=0;i<n;i++){const h=hash(no++,17),t=mat==='Ashlar'?['f4e2c2','ead4ae'][i%2]:tints[Math.floor(h*5)%5];wedge(b,x,y,r0,r1,TAU*(i+shift)/n,TAU*(i+1+shift)/n,z-.06,z+up+.010*(h-.5),mat,t)}
  // The band: enamel in a channel, with a gilt boss at each of its twenty-four steps and a lozenge in relief between them.
  P.disc(b,x,y,z-.028,6.45,7.42,'Inlay','b5493a',96);for(const r of [6.49,7.38])b.hoop([x,y,z-.012],r,.030,[1,0,0],[0,1,0],'Gilt','ffffff',120,8)
  for(let i=0;i<24;i++){const a=TAU*i/24,c=TAU*(i+.5)/24,m=6.935;b.at(x+m*cos(a),y+m*sin(a),z-.03,a*D,g=>g.lathe([[.15,0],[.145,.02],[.10,.032],[.085,.026],[.05,.045],[0,.050]],20,'Gilt','ffffff',{crease:50}))
   b.at(x+m*cos(c),y+m*sin(c),z-.028,c*D,g=>{const f=[[.30,0],[0,.46],[-.30,0],[0,-.46]],H=[0,0,.034];for(let e=0;e<4;e++)g.face([[...f[e],0],[...f[(e+1)%4],0],H],'Trim',e%2?'ffe9c4':'f2d6a6')})}
  // The boss: a low shield with a star of eight rays, a ring of cord about it.
  b.at(x,y,z-.05,0,g=>{g.lathe([[1.74,0],[1.74,.046],[1.66,.062],[1.52,.062],[1.46,.048],[1.40,.048]],72,'Trim',T.trim,{crease:38});g.lathe([[1.42,.046],[1.0,.056],[.5,.064],[0,.066]],72,'Inlay','9c3c30',{crease:70});g.hoop([0,0,.062],1.59,.022,[1,0,0],[0,1,0],'Gilt','ffffff',96,8)
   for(let i=0;i<8;i++){const a=TAU*i/8,R=i%2?.92:1.34,w=PI/8,l=.30,p=(r,t,h)=>[r*cos(t),r*sin(t),h];g.face([p(0,0,.104),p(l,a-w,.062),p(R,a,.066)],'Gilt','ffffff');g.face([p(0,0,.104),p(R,a,.066),p(l,a+w,.062)],'Gilt','d9a648')}
   g.lathe([[.17,.094],[.16,.112],[.09,.126],[0,.130]],28,'Aether','ffffff',{crease:60})})
  b.solid(x,y,0,q*1.4,q*1.4,z);for(const a of [0,45])b.solid(x,y,0,q*1.84,q*.76,z,{yaw:a});for(const a of [90,135])b.solid(x,y,0,q*1.84,q*.76,z,{yaw:a})
  // Four wards about it: a crystal on a gilt stem each, that keeps a stray spell in.
  for(let i=0;i<4;i++){const a=PI/4+i*PI/2,X=x+(q+.95)*cos(a),Y=y+(q+.95)*sin(a);b.at(X,Y,.07,0,g=>{g.lathe([[.42,0],[.42,.14],[.24,.24],[.12,.5],[.09,1.5],[.2,1.62],[.24,1.74],[0,1.76]],16,'Brass','ffffff',{crease:40});P.crystal(g,0,0,2.25,.26,'Aether');g.hoop([0,0,2.25],.42,.03,[1,0,0],[0,.3,.95],'Gold','ffffff',28,6);g.solid(0,0,0,.7,.7,2)});b.light(X,Y,2.4,{range:8,power:.8,color:'ff9a58'})}
  // Three rows of stone seats in the west, round the ring.
  for(let k=0;k<3;k++){const r0=q+1.5+k*.95,r1=r0+.95,H=.45+.42*k,m=14,A=i=>PI*(.80+.40*i/m),p=(r,i,e)=>[x+r*cos(A(i)),y+r*sin(A(i)),e];for(let i=0;i<m;i++){b.face([p(r0,i,H),p(r1,i,H),p(r1,i+1,H),p(r0,i+1,H)],'Trim','fbeccb');b.face([p(r0,i,.07),p(r0,i,H),p(r0,i+1,H),p(r0,i+1,.07)],'Trim','f0dcb0');if(k===2)b.face([p(r1,i,.07),p(r1,i,H),p(r1,i+1,H),p(r1,i+1,.07)].reverse(),'Ashlar',T.stone);if(i%2===0){const a=A(i+1),w=(r0+r1)/2;b.solid(x+w*cos(a),y+w*sin(a),0,.95,2*PI*.40/m*w*1.04,H,{yaw:a*D})}}
   for(const i of [0,m]){const f=[p(r0,i,.07),p(r1,i,.07),p(r1,i,H),p(r0,i,H)];b.face(i?f.reverse():f,'Ashlar',T.stone)}}}
 const rack=(x,y,a)=>b.at(x,y,.07,a,e=>e.life(g=>{g.box(0,0,0,1.9,.5,.12,'Wood','b98a5c');for(const z of [.35,1.15])g.bar([-.9,0,z],[.9,0,z],.07,.09,'Wood','c99868');for(const u of [-.9,.9])g.bar([u,0,0],[u,0,1.35],.09,.09,'Wood','a87850');for(let i=0;i<6;i++)g.bar([-.7+i*.28,-.14,.1],[-.7+i*.28,.12,2.0+.1*(i%3)],.045,.045,'Wood',i%2?'e8c090':'9a6a48');g.solid(0,0,0,1.9,.6,1.6)},1.15))
 rack(-8.6,DN+.7,180);rack(13.6,DN+.7,180);rack(20.2,1.4,90);rack(20.2,-11.2,90)
 for(const [x,y] of [[12.6,1.6],[12.6,-11.4],[19.6,-2.2],[19.6,-7.6]])b.at(x,y,.07,0,g=>{g.lathe([[.34,0],[.34,.08],[.12,.2],[.09,.95],[.2,1.02],[.42,1.2],[.46,1.36],[.4,1.36],[.06,1.2]],18,'Brass','ffffff',{crease:40});for(let i=0;i<9;i++){const t=i*2.4,q=.28*sqrt(i/9);g.ball(q*cos(t),q*sin(t),1.3,.09,i%3?'Ember':'Iron',i%3?'ffffff':'2c2622',6,4)}g.solid(0,0,0,.7,.7,1.4)})
 for(const [y,e] of [[-1.2,yA+EDGE-.3],[-8.6,DN]]){b.at(E+1.9,y,0,90,g=>R.pier(g,true));const s=sign(e-y);P.balustrade(b,[E+1.9,y+s*.9,0],[E+1.9,e,0],{ends:false,step:.4,pier:9})}
 b.light(RING[0],RING[1],5.0,{range:15,power:1.3,color:'ffb070'});b.light(16,-4.9,4.0,{range:9,power:.7,color:'ffb070'})
 // The south wing: one floor, lower than the rest, with three great lights and two gables over her banners.
 const big=[-8.6,2.3,13.2],low={roof:2.7,tint:T.ember,curve:.4,skin:room,glaze:{mat:'Stained',both:true,y:.2}}
 wing(b,[[X0,yD],[X1,yD]],3.2,hD,{...low,openings:(s,i,l)=>s==='r'?[...big.map(x=>P.open(x-X0,4.2,.95,2.8)),]:s==='l'?[P.open(X1+6,1.8,.07,2.8),P.open(X1-2,2.2,.07,2.8,{door:'hung'}),P.open(X1-10.5,1.8,1.2,3.0)].map(q=>({...q,sill:max(q.sill,q.door?.07:1.2)})):s==='start'?[]:[P.open(l/2,3.2,1.0,3.0)],
  dress:(g,s)=>{if(s==='r')for(const x of [-3.15,7.75])P.banner(g,x-X0,0,hD-.35,1.9,4.7)}})
 for(const x of [-3.15,7.75])b.at(x,yD-3.2-.06,0,0,g=>pediment(g,4.6,hD+.1,2.3,3,'Barrel',T.ember,{finial:false}))
 b.at(X1,yD,0,90,g=>{oculus(g,hD+1.0,.42);P.finial(g,0,.1,hD+2.85,.7)});b.face([[X0+.4,yD-2.8,.075],[X1-.4,yD-2.8,.075],[X1-.4,yD+2.8,.075],[X0+.4,yD+2.8,.075]],'Wood','e2bd92');b.face([[X0+.4,yD+2.8,hD-.3],[X1-.4,yD+2.8,hD-.3],[X1-.4,yD-2.8,hD-.3],[X0+.4,yD-2.8,hD-.3]],'Wood','d9a878')
 // The range in the north that closes a small court behind the arm: one floor, joined to the arm by a link at each end.
 const YC=yA+OUT,YS=yB-2.9,mid=[LW+2.8,LE-2.9],cw=mid[1]-mid[0],arches=[...[0,1,2,3,4,5].map(k=>P.open(mid[0]+(k+.5)*cw/6-BW,1.9,.9,2.8))];arches[2]=P.open(mid[0]+2.5*cw/6-BW,2.0,.07,2.8,{door:'hung'})
 wing(b,[[BW,yB],[BE,yB]],2.9,hB,{...low,roof:2.5,openings:(s,i,l)=>s==='r'?arches:null})
 wing(b,[[LW,YC-.2],[LW,YS+.4]],2.8,hB,{...low,roof:2.4,ends:false,openings:(s,i,l)=>s==='r'?[P.open(l/2,1.9,.9,2.8)]:null});wing(b,[[LE,YC-.2],[LE,YS+.4]],2.9,hB,{...low,roof:2.5,ends:false,openings:(s,i,l)=>s==='l'?[P.open(l/2,1.9,.9,2.8)]:null})
 b.box(-14.9,12.7,0,2.1,2.0,hB+1.6,'Ashlar','f3e2bd',{skip:'b'});chimney(b,-14.9,12.7,hB+1.5,5.4,1.2);b.solid(-14.9,12.7,0,2.1,2.0,hB);for(const x of [-7,11])chimney(b,x,yB+1.6,hB+.9,2.6,1.1)
 b.face([[BW+.4,yB-2.5,.075],[BE-.4,yB-2.5,.075],[BE-.4,yB+2.5,.075],[BW+.4,yB+2.5,.075]],'Wood','e2bd92');b.face([[BW+.4,yB+2.5,hB-.3],[BE-.4,yB+2.5,hB-.3],[BE-.4,yB-2.5,hB-.3],[BW+.4,yB-2.5,hB-.3]],'Wood','d9a878')
 // The small court: a long pool with a fire in a bowl at each end, beds of lilac, seats, and the steps down from the arm.
 b.face([[mid[0],YC,.072],[mid[1],YC,.072],[mid[1],YS,.072],[mid[0],YS,.072]],'Paving','ffeccb');const cm=(mid[0]+mid[1])/2+3,cy=(YC+YS)/2
 b.at(2,YC,0,180,g=>P.stairs(g,0,-1.6,.07,2.6,G-.07,1.6))
 for(const [x0,x1,y0,y1] of [[cm-5,cm+5,cy-.9,cy-.7],[cm-5,cm+5,cy+.7,cy+.9],[cm-5.2,cm-5,cy-.9,cy+.9],[cm+5,cm+5.2,cy-.9,cy+.9]])b.box((x0+x1)/2,(y0+y1)/2,.07,x1-x0,y1-y0,.42,'Trim',T.trim);b.face([[cm-5,cy-.7,.38],[cm+5,cy-.7,.38],[cm+5,cy+.7,.38],[cm-5,cy+.7,.38]],'Water','ffffff');b.face([[cm-5,cy-.7,.09],[cm+5,cy-.7,.09],[cm+5,cy+.7,.09],[cm-5,cy+.7,.09]],'Marble','9fd6cf');b.solid(cm,cy,0,10.4,1.8,.6)
 for(const x of [-8.4,cm-6.4,cm+6.4])b.at(x,cy,.07,0,g=>{g.lathe([[.34,0],[.34,.08],[.12,.2],[.09,.95],[.2,1.02],[.42,1.2],[.46,1.36],[.4,1.36],[.06,1.2]],18,'Brass','ffffff',{crease:40});for(let i=0;i<9;i++){const t=i*2.4,q=.28*sqrt(i/9);g.ball(q*cos(t),q*sin(t),1.3,.09,i%3?'Ember':'Iron',i%3?'ffffff':'2c2622',6,4)}g.solid(0,0,0,.7,.7,1.4);g.light(0,0,1.9,{range:7,power:.9,color:'ff9a58'})})
 for(const [x,y,k] of [[-6.4,YS-.8,1],[8,YS-.8,2],[7.4,YC+.8,3],[12.8,YC+.8,4],[-8.6,YC+.9,5]]){b.box(x,y,.07,2.6,1.1,.5,'Trim',T.trim);b.solid(x,y,0,2.6,1.1,.6);F.clump(b,x,y,.85,[1.25,.55,.55],40,k*71,{mat:k%2?'Blossom':'Leaf',size:.42,up:.5,least:-.2,tint:k%2?'d9b8f0':'9cc070'})}
 for(const x of [-2.6,11.6])b.at(x,YS-.75,.07,0,g=>g.life(S.bench))
 // The lantern over the bow: eight columns, a small dome, and in it the fire.
 b.at(xS+rc+rc*cos(PI*.75),yA-rc+rc*sin(PI*.75),h+2.2,0,g=>{g.lathe([[2.5,0],[2.5,1.7],[2.75,1.8],[2.75,2.05],[0,2.05]],8,'Ashlar',T.stone,{facet:true});for(let i=0;i<8;i++){const a=TAU*(i+.5)/8;P.column(g,2.15*cos(a),2.15*sin(a),2.05,2.5,.16)}
  g.lathe([[2.5,4.55],[2.75,4.65],[2.8,4.9],[2.5,4.95]],32,'Trim',T.trim,{crease:35});g.lathe([[2.55,4.95],[2.45,5.5],[2.1,6.1],[1.5,6.6],[.75,6.95],[.3,7.05],[0,7.08]],24,'Barrel',T.ember,{crease:60});g.lathe([[0,4.56],[2.5,4.55]],24,'Wood','d9a878');P.finial(g,0,0,7.0,1.1)
  g.lathe([[.5,2.05],[.5,2.2],[.2,2.35],[.16,2.7],[.7,2.95],[.95,3.2],[.88,3.22],[.1,3.0]],20,'Brass','ffffff',{crease:40});for(let i=0;i<22;i++){const t=i*2.4,q=.62*sqrt(i/22);g.ball(q*cos(t),q*sin(t),3.15+.5*(1-q),.19,'Ember',i%4?'ffffff':'ffd0a0',7,5)}g.light(0,0,3.8,{range:16,power:3,color:'ff9440'})})
}

// A straw man on a post, with a round shield for a mark.
function dummy(b,seed=1){b.box(0,0,0,.9,.9,.1,'Wood','a87850');b.bar([0,0,.1],[0,0,1.75],.1,.1,'Wood','a87850');b.lathe([[.18,.75],[.26,.95],[.27,1.25],[.2,1.5],[.08,1.56]],12,'Cloth','e2c078',{crease:60});b.bar([-.55,0,1.38],[.55,0,1.38],.1,.1,'Cloth','d8b468');b.ball(0,0,1.74,.16,'Cloth','ecd08c',12,8);for(const z of [.9,1.2,1.46])b.lathe([[.275,z-.02],[.285,z],[.275,z+.02]],12,'Cloth','8e2431');b.with([1,0,0,0, 0,0,-1,-.27, 0,1,0,1.18],g=>{P.disc(g,0,0,.0,0,.2,'Paint',seed%2?'a52c3a':'28507c',20);P.disc(g,0,0,.004,.12,.2,'Paint','f4e6c8',20);P.disc(g,0,0,.004,0,.05,'Gold','ffffff',12)});b.solid(0,0,0,.7,.7,1.8)}
// What stands in the rooms: below, a hall with straw men round the bow, an armoury and a healers' room in the arms; above, rooms for lessons, with desks and seats, and a library of the art.
function rooms(b){
 const put=(x,y,z,a,f,...q)=>b.at(x,y,z,a,g=>g.life(e=>f(e,...q),1.12)),tint='a52c3a'
 const rug=(x,y,z,w,d,a=0,c=tint)=>b.at(x,y,z,a,g=>{g.box(0,0,.012,w,d,.012,'Cloth',c,{skip:'b'});g.box(0,0,.02,w-.3,d-.3,.01,'Cloth','f1e2c0',{skip:'b'});g.box(0,0,.028,w-.42,d-.42,.01,'Cloth',c,{skip:'b'})})
 // The north arm. Below, an armoury and a workshop for staves, with the door to the small court between them; above, the room for lessons and one to read in.
 {const y=yA+1.4,back=yA+3.3;for(const x of [-6,0,6,12,18]){P.hanging(b,x,y,U-.3,.5,.26,{range:9,power:1.2});P.hanging(b,x,y,h-.4,.8,.26,{range:9,power:1.1,light:x%12!==0})}
  for(const x of [-8,-4,6.4,10.6,14.8])put(x,back,G,0,S.shelves,abs(x)|0);for(const x of [-5,8,15])put(x,y,G,0,S.workbench,abs(x)|0);put(18.8,back,G,0,S.crate);put(19.6,y+.6,G,10,S.barrel);put(-2.4,back,G,0,S.crate);rug(2,y-.2,G+.01,3,2.2)
  for(const x of [4.4,6.2,8.0,9.8,11.6])for(const e of [-1.35,-.45,.45,1.35])put(x,y+.2+e,U,90,S.chair);put(1.8,y+1.2,U,60,S.easel);put(1.7,y-.9,U,0,S.globe);put(2.8,y+.2,U,90,S.desk,3);rug(8,y+.2,U+.01,8.4,3.8)
  for(const x of [14.6,17.8])put(x,back,U,0,S.bookcase,x|0);put(16.4,y-.4,U,0,S.lowtable);put(15,y-.4,U,90,S.sofa,tint);put(17.8,y-.4,U,-90,S.sofa,tint);for(const x of [-8,-4.6,-1.2])put(x,back,U,0,S.bookcase,x+20|0);for(const x of [-6.6,-2.6])put(x,y-.3,U,0,S.roundtable)}
 // The corner: straw men below, under the lantern; a table for maps above.
 for(const [x,y,a] of [[-15.6,6.2,-60],[-13.6,8.6,-30],[-11.4,9.9,0]])put(x-1.1,y+1.1,G,a+15,dummy,x|0);P.hanging(b,-14.2,8,U-.3,.5,.26,{range:8,power:1.2});P.hanging(b,-14.2,8,h-.4,.8,.26,{range:8,power:1.1});put(-14.4,7.6,U,45,S.study)
 // The long wing: below, the healers' beds and a hall to warm up in; above, a library of the art.
 {const x=xS-1.4,back=xS-3.3;for(const y of [-18,-12,-6,0]){P.hanging(b,x,y,U-.3,.5,.26,{range:9,power:1.2});P.hanging(b,x,y,h-.4,.8,.26,{range:9,power:1.1,light:y!==-6})}
  for(const y of [-18.6,-15.2,-11.8])put(back-.1,y,G,90,S.bed,'f1e2c0');put(back,-9.2,G,90,S.shelves,9);put(x,-19.6,G,0,S.potplant,1);put(x+.3,-14.4,G,90,S.lowtable);for(const y of [-6,-2.6,.6])put(back+.4,y,G,90,dummy,-y|0);rug(x,-3,G+.01,5.6,2.4,90,'b98a4a')
  for(const y of [-18.6,-15,-11.4,-7.8,-4.2,-.6])put(back,y,U,90,S.bookcase,-y|0);rug(x,-12,U+.01,6,2.4,90);put(x+.2,-9.4,U,0,S.sofa,tint);put(x+.2,-11,U,90,S.lowtable);put(x+.2,-12.6,U,180,S.sofa,tint);put(x,-4,U,0,S.study);for(const e of [-.6,.6])for(const k of [-1,1])put(x+k*.85,-4+e,U,k>0?-90:90,S.chair)}
 // The south wing: the hall for practice, with mats down its middle and straw men at its ends.
 for(const x of [-9,-2,5,12])P.hanging(b,x,yD,hD-.35,.7,.26,{range:9,power:1.2});for(const x of [-6.5,.5,7.5])b.at(x,yD,.075,0,g=>{g.box(0,0,0,5.2,3.2,.05,'Cloth',x===.5?'8e2431':'b98a4a',{skip:'b',chamfer:.02});g.box(0,0,.05,4.6,2.6,.008,'Cloth','f1e2c0',{skip:'b',chamfer:0});g.box(0,0,.058,4.4,2.4,.008,'Cloth',x===.5?'8e2431':'b98a4a',{skip:'b',chamfer:0})})
 for(const e of [-1.6,0,1.6])put(-11.2,yD+e,.075,90,dummy,e+3|0);for(const x of [-3.2,7.8])put(x,yD-2.4,.075,180,S.bench);put(15.4,yD-2,.075,0,S.crate);put(15.6,yD-.8,.075,20,S.barrel)
 // The range in the north: the potions of the healers at one end, where the fighters eat at the other.
 for(const x of [-12,-5,2,9,16])P.hanging(b,x,yB,hB-.35,.6,.26,{range:9,power:1.2});for(const x of [-13.6,-10,-6.4])put(x,yB+2.3,.075,0,S.shelves,x+20|0);put(-10,yB,.075,0,S.workbench,3);for(const x of [7,11.4]){put(x,yB,.075,0,S.roundtable);for(const a of [0,90,180,270])b.at(x,yB,.075,a,g=>g.life(e=>e.at(0,-.95,0,0,S.chair)))}put(18.6,yB+1.8,.075,0,S.barrel);put(17.4,yB+2,.075,0,S.crate)
}
// A stone of a ring-shaped course, its upper edges cut back: from r0 to r1, a0 to a1, its top at zt.
function wedge(b,x,y,r0,r1,a0,a1,z0,zt,mat,tint){
 const gap=.011,c=.028,m=max(2,round((a1-a0)*r1/.45)),at=(r,a,z)=>[x+r*cos(a),y+r*sin(a),z],lo=r=>a0+gap/r,hi=r=>a1-gap/r,A=(r,i,e=0)=>lerp(lo(r)+e/r,hi(r)-e/r,i/m),R0=r0+gap,R1=r1-gap,uv=p=>[p[0]/3,p[1]/3]
 for(let i=0;i<m;i++){const top=[at(R0+c,A(R0+c,i,c),zt),at(R1-c,A(R1-c,i,c),zt),at(R1-c,A(R1-c,i+1,c),zt),at(R0+c,A(R0+c,i+1,c),zt)];b.face(top,mat,tint,{uv:top.map(uv)})
  b.face([at(R1-c,A(R1-c,i,c),zt),at(R1,A(R1,i),zt-c*.8),at(R1,A(R1,i+1),zt-c*.8),at(R1-c,A(R1-c,i+1,c),zt)],mat,tint);b.face([at(R0,A(R0,i),zt-c*.8),at(R0+c,A(R0+c,i,c),zt),at(R0+c,A(R0+c,i+1,c),zt),at(R0,A(R0,i+1),zt-c*.8)],mat,tint)
  b.face([at(R1,A(R1,i),zt-c*.8),at(R1,A(R1,i),z0),at(R1,A(R1,i+1),z0),at(R1,A(R1,i+1),zt-c*.8)],mat,tint);b.face([at(R0,A(R0,i),z0),at(R0,A(R0,i),zt-c*.8),at(R0,A(R0,i+1),zt-c*.8),at(R0,A(R0,i+1),z0)],mat,tint)}
 for(const s of [0,m]){const e=s?-1:1,f=[[at(R0,A(R0,s),zt-c*.8),at(R1,A(R1,s),zt-c*.8),at(R1-c,A(R1-c,s,c),zt),at(R0+c,A(R0+c,s,c),zt)],[at(R0,A(R0,s),z0),at(R1,A(R1,s),z0),at(R1,A(R1,s),zt-c*.8),at(R0,A(R0,s),zt-c*.8)]];for(const g of f)b.face(e>0?g:g.slice().reverse(),mat,tint)}
}
// The lights in the floor of the great ring, one set for each way to use it; the middle of the module is the ring's.
const LIT=.22+.026,band=(b,x,y,r0,r1,a0=0,a1=TAU,mat='Rune')=>{const n=max(6,ceil((a1-a0)*r1/.22)),p=(r,a)=>[x+r*cos(a),y+r*sin(a),LIT];for(let i=0;i<n;i++){const a=lerp(a0,a1,i/n),c=lerp(a0,a1,(i+1)/n);b.face([p(r0,a),p(r1,a),p(r1,c),p(r0,c)],mat,'ffffff')}}
const ray=(b,p,q,w,mat='Rune')=>{const l=hypot(q[0]-p[0],q[1]-p[1]),u=-(q[1]-p[1])/l*w/2,v=(q[0]-p[0])/l*w/2;b.face([[p[0]-u,p[1]-v,LIT],[q[0]-u,q[1]-v,LIT],[q[0]+u,q[1]+v,LIT],[p[0]+u,p[1]+v,LIT]],mat,'ffffff')}
const polar=(r,a,x=0,y=0)=>[x+r*cos(a),y+r*sin(a)]
const modes={
 // One duel: a great circle, two places to stand, and the line between them.
 duel(b){band(b,0,0,6.18,6.34);band(b,0,0,6.00,6.05);for(const s of [0,PI]){band(b,...polar(4.1,s),.86,.95);band(b,...polar(4.1,s),.70,.73);ray(b,polar(3.1,s),polar(1.9,s),.07)}band(b,0,0,1.80,1.86);for(let i=0;i<48;i++){const a=TAU*i/48,e=i%4===0;ray(b,polar(e?5.55:5.8,a),polar(6.0,a),e?.09:.045)}},
 // Three duels side by side: a circle for each pair, marked by quarters, and an arc that joins it to the next.
 pairs(b){const R=3.55;for(let i=0;i<3;i++){const a=PI/2+TAU*i/3,[X,Y]=polar(R,a);band(b,X,Y,2.52,2.66);band(b,X,Y,2.34,2.39);for(let k=0;k<12;k++){const t=TAU*k/12+a;ray(b,polar(k%3?2.39:2.06,t,X,Y),polar(2.52,t,X,Y),k%3?.05:.13)}band(b,0,0,6.20,6.30,a+.42,a+TAU/3-.42)}},
 // A lesson: eight places round the teacher's, each with its own small circle and a ray to the middle.
 lesson(b){band(b,0,0,1.90,2.02);band(b,0,0,6.22,6.30);for(let i=0;i<8;i++){const a=TAU*(i+.5)/8,[X,Y]=polar(4.65,a);band(b,X,Y,1.02,1.12);band(b,X,Y,.40,.44);ray(b,polar(2.02,a),polar(3.53,a),.06);for(const e of [-.6,.6])ray(b,polar(1.12,a+PI+e,X,Y),polar(1.34,a+PI+e,X,Y),.06)}},
 // Two sides: a border down the middle that nobody crosses, a field for each, and three marks in each field.
 sides(b){band(b,0,0,6.18,6.32);for(const s of [-1,1]){ray(b,[s*.22,-6.1],[s*.22,-1.85],.08);ray(b,[s*.22,1.85],[s*.22,6.1],.08);band(b,0,0,1.88,1.95,s>0?-PI/2+.12:PI/2+.12,s>0?PI/2-.12:PI*1.5-.12);for(const y of [-2.9,0,2.9]){const X=s*(y?3.1:4.5);band(b,X,y,.52,.60);ray(b,[X-s*.30,y],[X+s*.30,y],.06)}}for(let i=0;i<9;i++)for(const s of [-1,1]){const y=s*(2.2+i*.45);ray(b,[-.12,y],[.12,y+.16],.06)}}
}
// The stone that the ring is set from: a desk of stone with a dial of four signs, on the side where one comes in.
function ringstone(b){b.lathe([[.46,0],[.46,.10],[.36,.18],[.27,.34],[.24,.74],[.34,.88],[.40,.94]],24,'Trim',T.trim,{crease:38});b.with([1,0,0,0, 0,.92,-.39,0, 0,.39,.92,.98],g=>{g.lathe([[.44,-.10],[.47,-.04],[.47,.02],[.42,.05],[.38,.04],[0,.04]],40,'Marble','e8dcc8',{crease:40});g.hoop([0,0,.05],.36,.020,[1,0,0],[0,1,0],'Gilt','ffffff',48,8);g.hoop([0,0,.05],.13,.014,[1,0,0],[0,1,0],'Gilt','ffffff',32,8);for(let i=0;i<4;i++){const a=TAU*(i+.5)/4;g.ball(.245*cos(a),.245*sin(a),.055,.050,'Rune','ffffff',16,10);g.bar([.15*cos(TAU*i/4),.15*sin(TAU*i/4),.05],[.35*cos(TAU*i/4),.35*sin(TAU*i/4),.05],.014,.014,'Gilt','ffffff')}});b.solid(0,0,0,.8,.8,1.2)}
module.exports={ember,rooms,modes,ringstone,dummy,stop,lines:{E,G,U,RING}}
