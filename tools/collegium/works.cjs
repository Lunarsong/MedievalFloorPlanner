// The Artificers' Works: a tall hall for a colossus, open to its yard and the dock on the east, and beside it three floors
// of workshops: bays where smaller golems are made, benches for the students, and a loft for drawing under the roof. Every
// floor looks into the hall through arches. Drawn about its own origin, its ground at 0.
const P=require('./parts.cjs'),F=require('./flora.cjs'),S=require('./furnish.cjs'),B=require('./buildings.cjs'),E=require('./ember.cjs'),{theme:T}=require('./materials.cjs')
const {lerp,hash,random,unit,PI,TAU}=require('./core.cjs'),{sin,cos,abs,max,min,round,hypot,sqrt}=Math
const frame='2c6f62',{grounded,rows,chimney,dormer}=B,{stop}=E
// The hall from x X0 to X1, Y to either side; the block from x W0 to X0, B0 to either side; its floors and its eaves.
const X0=-2,X1=21,Y=9.5,H=15.5,ROOF=6,W0=-21,B0=11.5,U=4.4,V=8.8,h=13,t=.5
const glass={frame,mat:'StainedTeal',both:true,y:.2},room={t,back:true,inner:'Ashlar',innerTint:'fff3da'}

function works(b){
 grounded(b);const gate=P.open(0,11.4,0,6.6,{n:34}),floorAt=[0,U,V]
 // ---- The hall: high lights on both sides, the great arch on the east, and arches to the floors of the block on the west.
 for(const s of [-1,1])b.at(s>0?X1:X0,s*Y,0,s>0?180:0,g=>{const l=X1-X0,q=rows(l,[[2.0,5.6,2.5],[8.6,11.2,2.5]],5.2,1.2);P.wall(g,0,l,0,H,q,room);for(const k of q){P.window(g,k,{...glass,across:3});g.at(0,t,0,180,e=>P.surround(e,{...k,x:-k.x},{w:.22,proud:.07}))}P.plinth(g,[[0,0,0],[l,0,0]],.8,.15,'ecd6ac',false);P.band(g,[[0,0,7.4],[l,0,7.4]],.12,.24,T.trim,'Trim',false);P.crown(g,[[0,0,H-.5],[l,0,H-.5]],1.0,{closed:false,step:.65});for(let i=0;i<5;i++)P.pilaster(g,max(.45,min(l-.45,1.2+(l-2.4)*i/4)),.8,H-1.4,.8,.2);g.solid(l/2,.25,0,l,t,H);F.ivy(g,s>0?3.7:l-3.9,0,.2,2.0,8.5,s+31,{climb:true})})
 b.at(X1,-Y,0,90,g=>{const l=2*Y,q={...gate,x:Y};P.wall(g,0,l,0,H,[q],room);P.surround(g,q,{sill:false,w:.6,proud:.22});P.voussoirs(g,{...q,w:12.8,rise:6.4},{w:.6,count:27});g.at(0,t,0,180,k=>P.surround(k,{...q,x:-Y},{sill:false,w:.45,proud:.12}));P.plinth(g,[[0,0,0],[Y-6.6,0,0]],.8,.15,'ecd6ac',false);P.plinth(g,[[Y+6.6,0,0],[l,0,0]],.8,.15,'ecd6ac',false);P.crown(g,[[0,0,H-.5],[l,0,H-.5]],1.0,{closed:false});stop(g,0,l,0,H,[{...q,void:true}],.25,t)
  g.face([[0,0,H],[l,0,H],[Y,0,H+ROOF]],'Ashlar',T.stone);g.face([[l,t,H],[0,t,H],[Y,t,H+ROOF]],'Ashlar','fff3da')
  // A great wheel of gilt teeth over the arch, the mark of the house.
  g.at(Y,-.12,H+2.0,0,e=>{e.hoop([0,0,0],1.25,.12,[1,0,0],[0,0,1],'Gold','ffffff',36,8);e.hoop([0,0,0],.5,.10,[1,0,0],[0,0,1],'Gold','ffffff',24,7);for(let i=0;i<12;i++){const a=TAU*i/12;e.bar([1.25*cos(a),0,1.25*sin(a)],[1.55*cos(a),0,1.55*sin(a)],.24,.2,'Gold','ffffff');if(i%2)e.bar([.5*cos(a),0,.5*sin(a)],[1.25*cos(a),0,1.25*sin(a)],.09,.09,'Brass','ffffff')}e.ball(0,-.1,0,.24,'Aether','ffffff',12,8)})
  for(const x of [1.5,l-1.5])P.banner(g,x,0,H-1.6,1.4,5.2);for(const x of [Y-7.1,Y+7.1])P.sconce(g,x,3)})
 // The wall between the hall and the block: arches on every floor, with rails above.
 const bays=[-9.2,-4.6,0,4.6,9.2].filter(y=>abs(y)<Y-1.6)
 b.at(X0,-Y,0,90,g=>{const l=2*Y,q=[];for(const [i,z] of floorAt.entries())for(const y of [-6.9,-2.3,2.3,6.9])q.push(P.open(y+Y,3.0,z,z+1.9,{void:true,n:20,rise:1.25}))
  for(const [i,z] of floorAt.entries()){const top=i<2?floorAt[i+1]-.3:H,list=q.filter(k=>k.sill===z);P.wall(g,0,l,z-(i?.3:0),top,list,{...room,y:-.25});for(const k of list)for(const e of [0,180])g.at(0,e?.25:-.25,0,e,m=>P.surround(m,{...k,x:e?-k.x:k.x},{sill:false,w:.24,proud:.08}));stop(g,0,l,z-(i?.3:0),top,list,0,t);if(i)for(const k of list)if(!(i===1&&abs(k.x-Y)>5))P.balustrade(g,[k.x-1.45,0,z],[k.x+1.45,0,z],{h:.78,step:.3,pier:3});P.band(g,[[0,-.25,z+3.75],[l,-.25,z+3.75]],.1,.2,T.trim,'Trim',false)}
  g.face([[l,-.25,H],[0,-.25,H],[Y,-.25,H+ROOF]].reverse(),'Ashlar',T.stone);g.face([[l,.25,H],[0,.25,H],[Y,.25,H+ROOF]],'Ashlar','fff3da')})
 b.face([[X0-.25,-Y,.03],[X1,-Y,.03],[X1,Y,.03],[X0-.25,Y,.03]],'Marble','ffffff')
 // Its roof: tiles below, glass in the middle of the upper slope, boards within, and trusses of green iron.
 {const W=Y+.9,drop=-.9*ROOF/Y,at=(x,s,u,e=0)=>[x,s*W*(1-u),H+.1+lerp(drop,ROOF,u)+e],sk=[.42,.94],a=X0-.5,c=X1+.6,g0=X0+3,g1=X1-3
  for(const s of [-1,1]){const quad=(x0,x1,u0,u1,m,tint,e=0,flip=false)=>{const f=[at(x0,s,u0,e),at(x1,s,u0,e),at(x1,s,u1,e),at(x0,s,u1,e)];b.face((s<0)!==flip?f:f.reverse(),m,tint)}
   for(const [x0,x1,u0,u1] of [[a,c,0,sk[0]],[a,g0,sk[0],1],[g1,c,sk[0],1],[g0,g1,sk[1],1]]){quad(x0,x1,u0,u1,'Barrel',T.workshop);quad(x0,x1,u0,u1,'Wood','ffe0bd',-.16,true)}
   quad(g0,g1,sk[0],sk[1],'GlassTeal','ffffff',-.02);const n=11;for(let i=0;i<=n;i++)b.bar(at(lerp(g0,g1,i/n),s,sk[0]),at(lerp(g0,g1,i/n),s,sk[1]),.12,.15,'Iron','3a8a7e');for(const u of [sk[0],.6,.77,sk[1]])b.bar(at(g0,s,u),at(g1,s,u),.13,.15,'Iron','3a8a7e');for(const x of [a,c])b.bar(at(x,s,0,-.06),at(x,s,1,-.06),.2,.3,'Trim',T.trim);b.bar(at(a,s,0,-.08),at(c,s,0,-.08),.22,.22,'Trim',T.trim)}
  b.bar([a,0,H+ROOF+.18],[c,0,H+ROOF+.18],.34,.3,'Barrel',T.workshop);P.finial(b,c-.1,0,H+ROOF+.2,1.2)
  const yi=Y-t;for(let i=0;i<5;i++){const x=X0+2.2+i*(X1-X0-4.4)/4;for(const s of [-1,1]){const z=u=>H+.1+lerp(drop,ROOF,1-abs(u)/W);b.bar([x,s*yi,z(yi)-.5],[x,0,z(0)-.5],.36,.42,'Iron','24715f');const p=Array.from({length:13},(_,j)=>{const a=j/12*PI/2;return [x,s*(yi-.2-6.2*(1-cos(a))),11.9+6.0*sin(a)]});b.sweep(p,[[-.17,-.15],[.17,-.15],[.17,.15],[-.17,.15]],'Iron','2a8069',{up:[1,0,0]});P.column(b,x,s*(yi-.24),10.6,1.4,.26,{gilt:true});b.ball(x,s*(yi-.24),10.55,.28,'Gold','ffffff',12,7)}b.bar([x,-5,H+1.6],[x,5,H+1.6],.26,.3,'Iron','2a8069');b.ball(x,0,H+1.6,.26,'Gold','ffffff',12,7)}}
 // The walk along the hall's sides at the height of the block's first floor, on gilt brackets, and a bridge out to the colossus.
 for(const s of [-1,1]){const y0=s*(Y-t),y1=s*(Y-t-2.2),a=X0+.25,c=15.2;b.box((a+c)/2,(y0+y1)/2,U-.22,c-a,2.2,.22,'Wood','f0cda6');b.solid((a+c)/2,(y0+y1)/2,U-.22,c-a,2.2,.23);b.box((a+c)/2,y1,U-.36,c-a,.16,.4,'Iron','2a8069');for(let i=0;i<6;i++){const x=a+.6+i*(c-a-1.2)/5;b.bar([x,y0,U-1.9],[x,y1+s*.15,U-.3],.16,.18,'Iron','2a8069');b.ball(x,y1,U-.16,.12,'Gold','ffffff',8,5)}
  const open=s<0?[7.0,9.6]:null;for(const [u,v] of open?[[a,open[0]],[open[1],c]]:[[a,c]])P.balustrade(b,[u,y1+s*.12,U],[v,y1+s*.12,U],{h:.8,step:.34,pier:3.4});P.balustrade(b,[c-.1,y1+s*.12,U],[c-.1,y0,U],{h:.8,step:.34,pier:3})}
 b.box(8.3,-5.6,U-.2,2.4,2.6,.2,'Wood','e2bd92');b.solid(8.3,-5.6,U-.2,2.4,2.6,.21);for(const x of [7.1,9.5])P.balustrade(b,[x,-6.8,U],[x,-4.4,U],{h:.8,step:.34,pier:3});P.balustrade(b,[7.1,-4.4,U],[9.5,-4.4,U],{h:.8,step:.34,pier:3});for(const x of [7.2,9.4])b.box(x,-4.5,0,.2,.2,U-.2,'Wood','a87850');b.solid(8.3,-4.5,0,2.3,.3,U-.2)
 for(const [x,y] of [[2.5,0],[8.2,4.6],[8.2,-2.6],[15,0]])P.hanging(b,x,y,H+1.5,4.6,.6,{range:17,power:2.4});for(const s of [-1,1])for(const x of [1.2,17.6])b.at(x,s*(Y-t),0,s>0?0:180,g=>P.banner(g,0,0,H-3.4,1.3,4.2,{still:true}))
 // ---- The block: three rows of lights, its door on the west.
 const side=(g,l,list,door)=>{const q=[...list.flatMap(x=>[P.open(x,1.9,1.2,2.6),P.open(x,1.8,U+1.0,U+2.5),P.open(x,1.5,V+1.1,V+2.4)])].filter(k=>!(door&&abs(k.x-door.x)<2.4&&k.sill<2));if(door)q.push(door)
  P.wall(g,0,l,0,h,q,room);for(const k of q)if(k.door){P.surround(g,k,{sill:false,w:.36,proud:.14});g.at(0,t,0,180,e=>P.surround(e,{...k,x:-k.x},{sill:false,w:.24,proud:.07}));P.hung(g,k,{y:.25});for(const e of [-1,1])P.sconce(g,k.x+e*2.1,2.3,{light:true,range:7})}else{P.window(g,k,{...glass,across:3,up:2});g.at(0,t,0,180,e=>P.surround(e,{...k,x:-k.x},{w:.18,proud:.06}))}
  for(const z of [U-.2,V-.2])P.band(g,[[0,0,z],[l,0,z]],.12,.24,T.trim,'Trim',false);P.plinth(g,door?[[0,0,0],[door.x-1.7,0,0]]:[[0,0,0],[l,0,0]],.8,.15,'ecd6ac',false);if(door)P.plinth(g,[[door.x+1.7,0,0],[l,0,0]],.8,.15,'ecd6ac',false);P.crown(g,[[0,0,h-.5],[l,0,h-.5]],1.0,{closed:false,step:.65});for(const x of [.4,l-.4])P.pilaster(g,x,.8,h-1.4,.75,.18);stop(g,0,l,0,h,door?[door]:[],.25,t)}
 b.at(W0,B0,0,-90,g=>{side(g,2*B0,[2.6,6.6,11.5,16.4,20.4],P.open(B0,2.6,0,2.2,{door:'hung'}));for(const x of [4.6,18.4])P.banner(g,x,0,h-1.2,1.2,4.2);F.ivy(g,8.9,0,.2,1.6,7.4,77,{climb:true})})
 b.at(W0,-B0,0,0,g=>side(g,X0-W0,[2.6,7.2,11.8,16.4]));b.at(X0,B0,0,180,g=>side(g,X0-W0,[2.6,7.2,11.8,16.4]))
 for(const s of [-1,1])b.at(X0,s>0?Y:-B0,0,90,g=>{P.wall(g,0,B0-Y,0,h,[],room);P.crown(g,[[0,0,h-.5],[B0-Y,0,h-.5]],1.0,{closed:false});g.solid((B0-Y)/2,.25,0,B0-Y,t,h)})
 const xm=(W0+X0)/2;b.at(xm,0,0,0,g=>{P.hip(g,X0-W0,2*B0,[[0,0],[1.5,.6],[10.1,5.4]],'Barrel',T.workshop,{over:.6,z:h+.25,trim:'Barrel',ridgeTint:T.workshop})});for(const y of [-6.4,0,6.4])b.at(W0+1.7,y,h+1.0,-90,g=>dormer(g,1.5,T.workshop,'Barrel'));chimney(b,W0+5.0,8.6,h+1.8,6.2,2.0);chimney(b,W0+5.0,-8.6,h+1.8,4.6,1.5)
 // The floors: the stairs go up along the south wall and then along the north one, each through a well in the floor above.
 const a=W0+t,c=X0-.25,e=B0-t,w0=a+3.2,w1=w0+7.2,m=e-2.3,flat=(x0,y0,x1,y1,z,mat,tint,down)=>{const f=[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]];b.face(down?f.reverse():f,mat,tint)}
 flat(a,-e,c,e,.03,'Paving','fff0d6')
 for(const [z,s] of [[U,-1],[V,1]]){const R=[[a,-m,c,m],[a,min(s*e,s*m),w0,max(s*e,s*m)],[w1,min(s*e,s*m),c,max(s*e,s*m)],[a,min(-s*e,-s*m),c,max(-s*e,-s*m)]];for(const [x0,y0,x1,y1] of R){flat(x0,y0,x1,y1,z+.01,'Wood','f0cda6');flat(x0,y0,x1,y1,z-.3,'Wood','e2bd92',true);b.solid((x0+x1)/2,(y0+y1)/2,z-.3,x1-x0,y1-y0,.3)}
  for(const [x0,y0,x1,y1] of [[w0,s*m,w1,s*m],[w0,s*m,w0,s*e],[w1,s*m,w1,s*e]])b.box((x0+x1)/2,(y0+y1)/2,z-.42,abs(x1-x0)+.14,abs(y1-y0)+.14,.44,'Wood','a87850')
  P.balustrade(b,[w0,s*m,z],[w1,s*m,z],{h:.78,step:.3,pier:3.4});P.balustrade(b,[w0,s*m,z],[w0,s*(e-.1),z],{h:.78,step:.3,pier:3})
  const y=s*(e-1.05),run=w1-w0-.2,f=z-U;b.at(w0+.2,y,0,-90,g=>P.stairs(g,0,0,f,1.8,z-f,run,{under:f?0:.03,tint:'f4d4ae',mat:'Wood',side:'Wood',sideTint:'c99a6c'}));const r=s*(e-2.05);P.balustrade(b,[w0+.3,r,f],[w1-.1,r,z-.05],{h:.78,step:.3,pier:2.8,solid:false});for(let i=0;i<7;i++)b.solid(w0+.2+(i+.5)*run/7,r,f+i*U/7,run/7,.2,1.5)
  for(const x of [w0+3.6,w1+3.6])for(const y of [-6.2,-.0,6.2])b.box(x,y,z-.6,.34,.34,.3,'Trim',T.trim)}
 flat(a,-e,c,e,h-.3,'Wood','e2bd92',true)
 for(const x of [-14.4,-8.2])for(const y of [-5.6,0,5.6]){for(const [z,k] of [[0,U],[U,V],[V,h]])P.column(b,x,y,z,k-z-.3,z===0?.24:.19);b.solid(x,y,0,.6,.6,h)}for(const z of [U,V,h])for(const y of [-5.6,0,5.6])b.box((a+c)/2,y,z-.54,c-a,.28,.26,'Wood','a87850',{skip:'t'})
 for(const z of [U,V,h])for(const [x,y] of [[-17.4,-2.8],[-17.4,2.8],[-11.3,-6.8],[-11.3,0],[-11.3,6.8],[-5,-2.8],[-5,2.8]])if(!(abs(y)>6&&z===U&&y<0)&&!(abs(y)>6&&z===V&&y>0))P.hanging(b,x,y,z-.3,.55,.28,{range:9,power:1.1,light:(round(x+y+z))%2===0||abs(y)<1})
 // The forge, under the great chimney: a hood of stone, a bed of coals, an anvil.
 b.at(W0+5.0,e-.05,0,0,g=>{g.box(0,-.8,0,3.4,1.7,.95,'Ashlar','e6cfa2');g.box(0,-.8,.95,2.6,1.2,.08,'Iron','3a3430');for(let i=0;i<26;i++)g.ball(1.1*(hash(i,1)-.5)*2,-.8+.45*(hash(i,2)-.5)*2,1.05+.08*hash(i,3),.13,i%3?'Ember':'Iron',i%3?'ffffff':'2c2622',6,4);for(const x of [-1.6,1.6])g.box(x,-.8,.95,.3,1.6,1.6,'Ashlar','e6cfa2');g.lathe([[2.5,2.5],[2.5,2.8],[1.0,4.1]].map(p=>p),4,'Ashlar','f0dcb4',{facet:true});g.solid(0,-.8,0,3.6,1.8,U);g.light(0,-1.6,1.6,{range:9,power:1.6,color:'ff9440'})},1)
 b.at(W0+8.4,e-2.6,0,20,g=>g.life(k=>{k.lathe([[.3,0],[.32,.5],[.26,.55]],12,'Wood','8a5a38',{crease:30});k.box(0,0,.55,.34,.24,.2,'Iron','4b5058');k.box(.06,0,.75,.86,.26,.16,'Iron','5a6068',{chamfer:.03});k.bar([-.36,0,.83],[-.68,0,.86],.12,.1,'Iron','5a6068');k.solid(0,0,0,.8,.6,.95)},1.15))
}

// A golem on its stand, as far as it has come. `stage` 1 rods and a chest frame, 2 plates on the chest and an arm, 3 all but the head, 4 whole. As tall as a tall person.
function golemling(b,stage=1){
 const I='f4ead2',J='Iron',j='4b5058',plate=(x,y,z,r,l,d=[0,0,1])=>b.at(x,y,z,0,g=>g.lathe([[r*.7,0],[r,l*.12],[r*1.04,l*.45],[r*.86,l*.9],[r*.6,l]],14,'Trim',I,{crease:50})),rod=(p,q,r=.045)=>b.bar(p,q,r*2,r*2,J,j),knob=(p,r=.09)=>{b.ball(...p,r,J,j,10,7);b.hoop(p,r*1.05,.018,[1,0,0],[0,0,1],'Gold','ffffff',14,5)}
 b.lathe([[.85,0],[.85,.10],[.75,.14],[0,.14]],28,'Wood','a87850',{crease:30});b.hoop([0,0,.145],.6,.02,[1,0,0],[0,1,0],'Gold','ffffff',28,5);b.bar([0,.42,.1],[0,.42,2.3],.08,.08,'Wood','8a5a38');b.bar([0,.42,1.75],[0,.1,1.75],.05,.05,'Iron','5a616b');b.solid(0,0,0,1.3,1.3,2.2)
 const z=.14;for(const s of [-1,1]){rod([s*.18,0,z+.1],[s*.17,0,z+.85]);knob([s*.18,-.02,z+.48]);knob([s*.17,0,z+.88]);b.box(s*.18,-.07,z,.17,.34,.12,'Trim',I,{chamfer:.04});if(stage>1||s>0){plate(s*.18,0,z+.12,.12,.32);plate(s*.175,0,z+.54,.14,.32)}}
 b.at(0,0,z+.84,0,g=>g.lathe([[.14,0],[.24,.08],[.25,.2],[.16,.28]],16,stage>1?'Trim':J,stage>1?I:j,{crease:45}),[1,.75,1]);rod([0,0,z+1.0],[0,0,z+1.72],.06);b.ball(0,-.02,z+1.36,.11,'Aether','ffffff',12,8)
 if(stage===1){for(const r of [.2,.27,.3,.26])b.hoop([0,0,z+1.16+[.2,.27,.3,.26].indexOf(r)*.13],r,.018,[1,0,0],[0,.75,0],'Brass','ffffff',22,5)}else{b.at(0,0,z+1.1,0,g=>{g.lathe([[.18,0],[.3,.14],[.37,.34],[.34,.52],[.16,.64]],18,'Trim',I,{crease:45});g.lathe([[.375,.30],[.395,.33],[.385,.40],[.36,.42]],20,'Gold','ffffff',{crease:40})},[1.12,.78,1]);b.ball(0,-.30,z+1.42,.075,'Aether','ffffff',10,7);b.hoop([0,-.30,z+1.42],.10,.02,[1,0,0],[0,0,1],'Gold','ffffff',18,5)}
 for(const s of [-1,1]){if(stage===2&&s<0)continue;const S=[s*.46,0,z+1.58],e=[s*.58,-.04,z+1.14],h=[s*.56,-.2,z+.76];knob(S,.13);if(stage>1){b.ball(S[0]+s*.02,0,S[2]+.02,.18,'Trim',I,14,9,.85);b.hoop([S[0],0,S[2]-.02],.185,.02,[1,0,0],[0,1,0],'Gold','ffffff',18,5)}rod(S,e);knob(e);rod(e,h);if(stage>2){plate(e[0],e[1]/2,e[2]+.05,.10,.3);b.ball(...h.map((v,k)=>(v+e[k])/2),.11,'Trim',I,12,8,1.5)}b.box(h[0],h[1]-.02,h[2]-.16,.13,.16,.18,'Trim',I,{chamfer:.04})}
 if(stage>3){b.at(0,-.02,z+1.78,0,g=>{g.lathe([[.10,0],[.17,.06],[.19,.2],[.17,.32],[.09,.4],[0,.42]],16,'Trim',I,{crease:60});g.hoop([0,0,.26],.19,.02,[1,0,0],[0,1,.2],'Gold','ffffff',20,5);for(const s of [-1,1])g.ball(s*.07,-.165,.2,.032,'Aether','ffffff',8,6)})}else{knob([0,0,z+1.74],.07);b.bar([0,.42,2.28],[0,-.0,2.28],.05,.05,'Wood','8a5a38');if(stage===3)b.bar([0,0,2.28],[0,0,2.05],.015,.015,'Iron','4b5058')}
}
// A part of a golem that lies on its bench: an arm in clamps, or a chest open to its crystal.
function piece(b,kind=1){
 S.workbench(b,kind);const I='f4ead2';if(kind%2){b.bar([-.55,-.1,1.12],[.1,-.1,1.12],.07,.07,'Iron','4b5058');for(const [x,r] of [[-.36,.13],[.02,.11]]){b.at(x,-.1,1.12,0,g=>g.ball(0,0,0,r,'Trim',I,14,9),[1.6,1,1]);b.hoop([x-.13,-.1,1.12],r*.8,.016,[0,1,0],[0,0,1],'Gold','ffffff',18,5)}b.ball(.22,-.1,1.12,.09,'Gold','ffffff',10,7);b.box(.36,-.1,1.04,.2,.16,.14,'Trim',I,{chamfer:.04});for(const x of [-.3,.12])b.box(x,-.1,.94,.06,.34,.12,'Wood','8a5a38')}
 else{b.at(-.35,-.08,.95,0,g=>{g.lathe([[.18,0],[.30,.14],[.36,.34],[.32,.5],[.15,.6]],18,'Trim',I,{crease:45,from:-200,to:60});g.ball(0,0,.32,.12,'Aether','ffffff',12,8);g.hoop([0,0,.32],.2,.018,[1,0,0],[0,.4,.9],'Gold','ffffff',20,5)})}
}
// Everything that stands in the works: [name, how it is drawn, x, y, z, yaw], at the size that people use.
function fitout(){
 const l=[],p=(n,f,x,y,z,a=0,o)=>l.push([n,f,x,y,z,a,o]),bench=(i,x,y,z,a)=>p('Workbench '+i,b=>S.workbench(b,i),x,y,z,a),part=(i,x,y,z,a)=>p('Golem part '+i,b=>piece(b,i),x,y,z,a),shelf=(i,x,y,z,a)=>p('Shelves '+i,b=>S.shelves(b,i),x,y,z,a),made=(i,x,y,z,a)=>p('Golem made '+i,b=>golemling(b,i),x,y,z,a)
 // Below: four bays of the masters, each with a golem on its way, benches and shelves.
 for(const [x,y,i,a] of [[-17.0,-3.0,1,90],[-11.3,-3.0,2,0],[-11.3,3.0,3,180],[-5.2,-3.2,4,0],[-5.2,3.2,2,180]])made(i,x,y,0,a)
 part(1,-18.0,-6.2,0,0);bench(2,-15.2,-1.2,0,180);part(2,-10.2,-7.6,0,180);bench(1,-10.2,7.8,0,0);part(1,-5.2,-7.2,0,180);bench(2,-5.2,7.4,0,0);shelf(1,-7.4,10.5,0,0);shelf(2,-5.0,-10.5,0,180);shelf(1,-7.5,-10.5,0,180);shelf(2,-4.9,10.5,0,0);shelf(1,-20.1,-9.4,0,90)
 // The first floor: the students' own benches in rows, and what they have made.
 for(const [k,y] of [-7.4,-3.2,3.2,7.4].entries())for(const [m,x] of [-11.3,-6.0].entries()){if(y<-7&&x<-8)continue;bench(1+(k+m)%2,x,y,U,0);p('Work stool',stool,x-.35,y-.62,U);p('Work stool',stool,x+.35,y-.62,U)}
 for(const [x,y,i] of [[-18.6,0,3],[-18.6,3.6,4],[-18.6,7.2,1]])made(i,x,y,U,-90);shelf(2,-12,10.5,U,0);shelf(1,-9.6,10.5,U,0);shelf(2,-6.0,10.5,U,0);p('Crystals',S.crystals,-3.2,10.4,U);p('Easel',S.easel,-18.2,-3.4,U,-70);p('Crystals',S.crystals,-3.1,-10.4,U)
 for(const [x,y,i,a] of [[-15.2,-3.2,2,20],[-15.2,3.4,3,-30],[-15.2,7.6,4,10]]){made(i,x,y,U,a);p('Rug round',b=>{b.lathe([[1.25,.0],[1.25,.02],[0,.02]],40,'Cloth','2f6f8f');b.lathe([[1.12,.024],[1.0,.024]],40,'Cloth','e9b44c')},x,y,U)}part(1,-8.6,-.1,U,30);part(2,-5.2,-.1,U,-40);for(const y of [-1.6,1.6])shelf(1,-20.1,y*4.6,U,90)
 // The loft: drawing tables, easels, a globe, books, and seats to talk in.
 for(const [x,y] of [[-11.3,-3.0],[-11.3,-7.6],[-5.6,-7.6],[-5.6,-3.0]])p('Study table',S.study,x,y,V,90);for(const [x,y] of [[-11.3,-3.0],[-5.6,-7.6]])for(const s of [-1,1])for(const e of [-.8,.8])p('Chair',S.chair,x+e*.8,y+s*.72,V,s>0?180:0)
 for(const [x,y,a] of [[-18.4,-8.4,-60],[-18.6,-4.6,-90],[-18.4,-.6,-110]])p('Easel',S.easel,x,y,V,a);p('Globe',S.globe,-16.4,-9.9,V);for(const x of [-13.6,-10.6,-7.6])p('Book case '+(1+abs(round(x))%3),b=>S.bookcase(b,1+abs(round(x))%3),x,-10.6,V,180);for(const i of [1,2,3])p('Book case '+i,b=>S.bookcase(b,i),-4.4-i*.0,4+i*1.9,V,-90);p('Round table',S.roundtable,-7.4,3.0,V);for(const a of [0,90,180,270])p('Chair',S.chair,-7.4+.66*sin(a*PI/180),3.0-.66*cos(a*PI/180),V,a)
 for(const [x,y,c] of [[-11.3,-3.0,'2f6f8f'],[-5.6,-7.6,'7a4fa8'],[-7.4,3.0,'b8503c'],[-15.6,6.4,'2f8f88']])p('Rug '+c,b=>{b.lathe([[2.5,0],[2.5,.02],[0,.02]],56,'Cloth',c);b.lathe([[2.3,.024],[2.12,.024]],56,'Cloth','e9c878')},x,y,V,0);for(const [x,y,i,a] of [[-15.6,6.4,1,30],[-18.4,9.4,2,0]])made(i,x,y,V,a);for(const [x,y] of [[-13.6,9.8],[-19.4,3.6]])p('Pot plant',b=>S.potplant(b,1),x,y,V)
 // In the hall: crates, barrels and scaffolds about the colossus, and its spare hand.
 for(const [x,y,s] of [[18.6,7.6,1.2],[17.2,7.8,1],[18.4,6.2,.9],[18.8,-7.6,1.2],[.4,-7.4,1],[1.6,-7.9,.9]])p('Crate',b=>S.crate(b),x,y,0,x*9,{scale:s});for(const [x,y] of [[16.0,7.9],[19.3,-6.2],[.3,7.9]])p('Barrel',S.barrel,x,y,0);bench(1,3.2,7.2,0,0);bench(2,13.6,7.4,0,0);part(2,15.6,-7.0,0,200);part(1,10.4,7.6,0,20);bench(2,6.6,-7.9,0,180);bench(1,9.6,-7.9,0,180);shelf(1,12.6,-8.5,0,180);shelf(2,6.8,8.5,0,0);p('Easel',S.easel,3.0,-6.4,0,200);p('Scaffold',S.scaffold,3.6,3.6,0,35,{scale:1.25});p('Scaffold',S.scaffold,13.4,2.8,0,-40,{scale:1.25});p('Scaffold',S.scaffold,13.2,-4.6,0,-130,{scale:1.1})
 return l
}
const stool=b=>{b.lathe([[.17,.48],[.19,.50],[.19,.54],[0,.55]],14,'Wood','c99a6c',{crease:35});for(let i=0;i<3;i++){const a=TAU*i/3;b.bar([.1*cos(a),.1*sin(a),.49],[.18*cos(a),.18*sin(a),0],.035,.035,'Wood','8a5a38')}}
module.exports={works,golemling,piece,fitout,size:{X0,X1,Y,H,W0,B0,U,V,h}}
