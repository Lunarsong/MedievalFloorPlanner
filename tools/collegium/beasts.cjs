// The isle where magical beasts are studied. There is no cage on it: each kind has a garden made for it, and the paths run
// between. A lagoon with an arch of rock, crags that stay warm, a hill of tall grass for what flies, a grove that glows at
// night, warrens with round doors; an old tortoise that sleeps under its own garden; and the lodge, an open study below a
// deck to watch from. Drawn about the isle's middle, its ground at 0.
const P=require('./parts.cjs'),F=require('./flora.cjs'),R=require('./terrain.cjs'),S=require('./furnish.cjs'),B=require('./buildings.cjs'),V=require('./gardens.cjs'),H=require('./palmhouse.cjs'),{theme:T}=require('./materials.cjs')
const {lerp,hash,random,unit,PI,TAU}=require('./core.cjs'),{sin,cos,abs,max,min,round,hypot,sqrt}=Math
const D=180/PI,TEAL='2f8f88'
// Where each garden lies, and how far round it nothing else grows: the scatter of the campus asks.
const places={lodge:[7,-12,11.5],lagoon:[-19,-9,10.5],crags:[29,-6,8.5],hill:[24,14,9],grove:[-18,14,9.5],warren:[5,20,8],tortoise:[7,5,6.4]}

// ---- The lodge: arches on three sides and books along the fourth; a stair on the west goes up to the deck.
function lodge(b){
 B.grounded(b);const X=8,Y=5.2,h=4.6,q=(l,n)=>Array.from({length:n},(_,i)=>P.open((i+.5)*l/n,l/n-.75,0,2.5,{n:18,rise:min((l/n-.75)/2,1.25)}))
 for(const [x,y,a,l,n] of [[-X,-Y,0,2*X,5],[X,-Y,90,2*Y,3],[X,Y,180,2*X,0],[-X,Y,-90,2*Y,3]])b.at(x,y,0,a,g=>{const o=n?q(l,n):B.rows(l,[[1.2,2.5,1.5]],3.4);P.wall(g,0,l,0,h,o,{t:.45,back:true,inner:'Ashlar',innerTint:'fff3da'});for(const e of o)if(n){P.surround(g,e,{sill:false,w:.22,feet:false});g.at(0,.45,0,180,k=>P.surround(k,{...e,x:-e.x},{sill:false,w:.18,proud:.07,feet:false}))}else{P.window(g,e,{frame:'2c6f62',mat:'Stained',both:true,y:.2});g.at(0,.45,0,180,k=>P.surround(k,{...e,x:-e.x},{w:.18,proud:.06}))}
  P.crown(g,[[0,0,h-.5],[l,0,h-.5]],.85,{closed:false,step:.6});if(n)for(let i=0;i<=n;i++){const u=max(.2,min(l-.2,i*l/n));P.column(g,u,-.1,0,2.6,.2);g.solid(u,.15,0,.75,.7,h)}else g.solid(l/2,.22,0,l,.45,h);if(!n)for(const u of [.2,.8])F.ivy(g,l*u,0,.2,1.8,3.8,round(u*9)+3,{climb:true});P.balustrade(g,[a===-90?2.6:.1,.15,h+.05],[l-.1,.15,h+.05],{h:.8,step:.34,pier:3.2})})
 b.face([[-X-.4,-Y-.5,.05],[X+.4,-Y-.5,.05],[X+.4,Y,.05],[-X-.4,Y,.05]],'Paving','fff0d6');b.solid(0,-.2,-1,2*X+.8,2*Y+.6,1.05)
 b.box(0,0,h-.28,2*X-.8,2*Y-.8,.3,'Wood','e2bd92',{skip:'nsew'});b.face([[-X,-Y,h+.04],[X,-Y,h+.04],[X,Y,h+.04],[-X,Y,h+.04]],'Paving','ffffff');b.solid(0,0,h-.28,2*X,2*Y,.32);for(let i=0;i<5;i++)b.box(-6.2+i*3.1,0,h-.52,.26,2*Y-.8,.25,'Wood','a87850',{skip:'t'})
 // The stair, with a landing at the deck.
 b.at(-X-1.15,-Y+.2,0,0,g=>P.stairs(g,0,0,0,2.0,h+.04,7.6,{under:0}));b.box(-X-1.15,-Y+8.9,0,2.2,2.2,h+.02,'Ashlar','f3e2bd',{skip:'b',chamfer:0});b.box(-X-1.15,-Y+8.9,h+.02,2.26,2.26,.03,'Paving','ffffff',{chamfer:0});b.solid(-X-1.15,-Y+8.9,0,2.2,2.2,h+.04)
 P.balustrade(b,[-X-2.1,-Y+.3,.05],[-X-2.1,-Y+7.8,h],{h:.8,step:.34,pier:2.6,solid:false});P.balustrade(b,[-X-2.1,-Y+7.8,h],[-X-2.1,-Y+9.9,h],{h:.8,step:.34,pier:3});P.balustrade(b,[-X-2.1,-Y+9.9,h],[-X,-Y+9.9,h],{h:.8,step:.34,pier:3});for(let i=0;i<7;i++)b.solid(-X-2.1,-Y+.3+(i+.5)*1.08,(i+.2)*h/7,.25,1.1,1.5)
 // On the deck: a round roof on eight columns, spyglasses at the rail, seats.
 b.at(3.4,0,h+.04,0,g=>{for(let i=0;i<8;i++){const a=TAU*(i+.5)/8;P.column(g,3.2*cos(a),3.2*sin(a),0,2.8,.15);g.solid(3.2*cos(a),3.2*sin(a),0,.35,.35,2.8)}g.lathe([[3.3,2.8],[3.55,2.9],[3.6,3.15],[3.3,3.2]],40,'Trim',T.trim,{crease:35});g.lathe([[0,2.82],[3.3,2.8]],40,'Wood','d9a878');g.lathe([[3.75,3.15],[3.3,3.55],[2.4,4.1],[1.2,4.7],[.4,5.2],[0,5.4]],40,'Seam',T.copper,{crease:60});P.finial(g,0,0,5.3,1.0);P.hanging(g,0,0,2.8,.5,.28,{range:9,power:1.3});g.at(0,0,0,0,k=>k.life(e=>S.roundtable(e),1.12));for(const a of [30,150,270])g.at(0,0,0,a,k=>k.life(e=>e.at(0,-.95,0,0,S.chair),1.12))})
 for(const [x,y,a] of [[-6.4,-4.2,-30],[-6.6,3.6,-150],[-1.6,-4.2,15]])b.at(x,y,h+.04,a,g=>{for(let i=0;i<3;i++){const t=TAU*i/3;g.bar([.36*cos(t),.36*sin(t),0],[0,0,1.05],.05,.05,'Wood','a87850')}g.ball(0,0,1.08,.07,'Gold','ffffff',10,7);g.bar([0,.45,.98],[0,-.5,1.24],.11,.11,'Brass','ffffff');g.bar([0,-.5,1.24],[0,-.72,1.30],.15,.15,'Gold','ffffff');g.solid(0,0,0,.6,.6,1.2)})
 for(const [x,y] of [[-7.2,0],[7.1,-4.3],[7.1,4.3]])b.at(x,y,h+.04,0,g=>{P.pot(g,0,0,0,1.1);F.cypress(g,round(x+y)+9,2.5);g.solid(0,0,0,.9,.9,2)})
 // The study: long tables, books to the ceiling, drawings on easels, eggs in nests of straw, a globe.
 const put=(x,y,a,f,...r)=>b.at(x,y,.05,a,g=>g.life(e=>f(e,...r),1.12));for(const x of [-6.4,-3.9,-1.3,1.3,3.9,6.4])put(x,Y-.85,0,S.bookcase,round(x)+9);for(const x of [-4.2,0,4.2]){put(x,-.9,90,S.study);for(const s of [-1,1])for(const e of [-.85,.85])put(x+e,-.9+s*.85,s>0?180:0,S.chair)}put(-6.6,2.0,-50,S.easel);put(6.6,2.0,50,S.easel);put(-6.7,-3.4,0,S.globe);put(2.1,2.2,0,S.workbench,1);put(-2.4,2.2,0,S.workbench,2);for(const x of [-4.65,0,4.65])P.hanging(b,x,-.6,h-.3,.5,.28,{range:9,power:1.4});for(const x of [6.4])nest(b,x,-3.2,.05,.62,3,'d9b0ff')
 for(const s of [-1,1])b.at(s*(X+.9)*(s>0?1:0)+(s<0?-4.8:0),-Y-1.3,0,0,g=>{P.pot(g,0,0,0,1.2);F.cypress(g,4+s,2.8);g.solid(0,0,0,.9,.9,2)})
}
// A ring of twigs with eggs in it.
function nest(b,x,y,z,r,eggs,tint='ffe2a8',mat='Trim'){b.at(x,y,z,0,g=>{for(let i=0;i<46;i++){const a=TAU*hash(i,1),q=r*(.78+.30*hash(i,2)),h=.05+r*.5*hash(i,3),l=r*(.45+.3*hash(i,4));g.bar([q*cos(a)-l*sin(a),q*sin(a)+l*cos(a),h],[q*cos(a+.2)+l*sin(a),q*sin(a+.2)-l*cos(a),h+r*.14*(hash(i,5)-.3)],.05,.05,'Wood',['c99a6c','a87850','e0b88a'][i%3])}g.lathe([[r*.85,.06],[r*.4,.10],[0,.12]],20,'Cloth','e8cf8e');for(let i=0;i<eggs;i++){const a=TAU*i/eggs+.4,q=eggs>1?r*.34:0;g.at(q*cos(a),q*sin(a),.1,i*40,k=>k.lathe([[0,0],[r*.16,r*.04],[r*.23,r*.18],[r*.21,r*.34],[r*.11,r*.48],[0,r*.53]],14,mat,tint,{crease:70}))}g.solid(0,0,0,r*1.9,r*1.9,r*.55)})}
// A rock: a body cut by many planes, as stone breaks, its faces a little worn. `r` are its half sizes about (x, y, z).
const grain=(x,y,z,s)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),f=t=>t*t*(3-2*t),u=f(x-i),v=f(y-j),w=f(z-k),h=(a,c,e)=>hash(i+a,(j+c)*7.3+(k+e)*131.7,s);return lerp(lerp(lerp(h(0,0,0),h(1,0,0),u),lerp(h(0,1,0),h(1,1,0),u),v),lerp(lerp(h(0,0,1),h(1,0,1),u),lerp(h(0,1,1),h(1,1,1),u),v),w)-.5}
const body=(r,seed)=>{const go=random(seed*733+5),cuts=Array.from({length:24},(_,i)=>{const z=1-2*(i+.5)/24,a=i*2.4+go()*.9,q=sqrt(1-z*z);return [unit([q*cos(a)+.3*(go()-.5),q*sin(a)+.3*(go()-.5),z+.3*(go()-.5)]),.70+.30*go()]})
 return d=>{let t=1.15;for(const [n,h] of cuts){const e=d[0]*n[0]+d[1]*n[1]+d[2]*n[2];if(e>.05)t=min(t,h/e)}const g=.20*grain(d[0]*3+9,d[1]*3+9,d[2]*3+9,seed)+.11*grain(d[0]*7+20,d[1]*7+20,d[2]*7+20,seed+1)-.05*abs(grain(d[0]*5+3,d[1]*5+3,d[2]*9+3,seed+2));return [0,1,2].map(i=>d[i]*(t+g)*r[i])}}
const ROCK=3.4 // what one picture of the stone covers
function rock(b,x,y,z,r,seed,tint='fff2e0',mat='Crag'){
 const at=body(r,seed),n=44,m=24,D0=(i,j)=>{const a=TAU*i/n,e=PI*j/m;return [sin(e)*cos(a),sin(e)*sin(a),cos(e)]},P0=(i,j)=>at(D0(i,j)),N0=(i,j)=>{const e=.35,q=min(m-.5,max(.5,j)),A=P0(i+e,q),B=P0(i-e,q),C=P0(i,q+e),E=P0(i,q-e),u=A.map((v,k)=>v-B[k]),v=C.map((w,k)=>w-E[k]),c=unit([v[1]*u[2]-v[2]*u[1],v[2]*u[0]-v[0]*u[2],v[0]*u[1]-v[1]*u[0]]);return c}
 const pts=[],nor=[];for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){pts.push(P0(i,j).map((v,k)=>v+[x,y,z][k]));nor.push(N0(i,j))}const w=n+1
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){const q=[(j+1)*w+i,(j+1)*w+i+1,j*w+i+1,j*w+i],f=j===0?[q[0],q[1],q[2]]:j===m-1?[q[0],q[2],q[3]]:q,mid=[0,1,2].map(a=>f.reduce((t,k)=>t+abs(nor[k][a]),0)*(a===2?1.15:1)),side=mid.indexOf(max(...mid));if(f.every(k=>pts[k][2]<-.4))continue
  // The stone's picture lies along one of three planes, not along each face: its grain runs on from face to face.
  const uv=f.map(k=>{const p=pts[k];return (side===0?[p[1],p[2]]:side===1?[p[0],p[2]]:[p[0],p[1]]).map(v=>v/ROCK)}),shade=k=>{const i=k%w,j=(k-i)/w;return F.tone(tint,.80+.28*(1-j/m)+.14*grain((i%n)*.5,j*.5,0,seed+3))}
  b.face(f.map(k=>pts[k]),mat,tint,{normals:f.map(k=>nor[k]),uv,tints:f.map(shade)})}
}
const stone=(b,x,y,h,w,seed,tint='fff2e0')=>{rock(b,x,y,h*.36,[w*1.0,w*.8,h*.72],seed,tint);b.solid(x,y,0,w*1.5,w*1.2,h)}

// ---- The gardens.
function lagoon(b){
 const go=random(31),lobe=a=>1+.16*sin(2*a+.4)+.09*sin(3*a+1),q=8.2,z=V.pool(b,0,0,q,{lobe})
 for(let i=0;i<46;i++){const a=go()*TAU,r=q*.92*sqrt(go());if(hypot(r*cos(a)-.6,r*sin(a)-1)<3)continue;V.lily(b,r*lobe(a)*.95*cos(a),r*lobe(a)*.95*sin(a),z,.28+.36*go(),go()*360,['6f9c48','7fab50','5f8c44','8fae58'][i%4]);if(i%5===0)V.lotus(b,r*.95*cos(a),r*.95*sin(a),z+.03,1.2+.6*go(),['ffd3ea','e9d4ff','fff4f8'][i%3])}
 // An arch of rock that stands in the water, worn by it, with ivy on its back and lights below.
 for(let i=0;i<=10;i++){const a=PI*i/10,w=1.05+.55*(abs(i-5)/5)**1.5+.2*hash(i,9);rock(b,.6-3.3*cos(a),1+.35*sin(a*2),-.1+3.5*sin(a),[w,w*.95,w*.95],i+40,['e8d9bd','dccbac','efe2c8'][i%3])}for(const [x,y,r,i] of [[-4.3,.2,.9,1],[5.2,1.9,1.0,2],[3.2,-.4,.7,3],[-1.9,2.5,.8,4]])rock(b,x,y,.1,[r,r*.85,r*.8],i+60);for(const [x,z] of [[-1.9,3.6],[.8,4.5],[2.9,3.4]])F.fern(b,x,1,z,.6,round(x*9)+70);F.ivy(b,1.2,.05,4.5,2.0,2.0,11,{n:24});for(const s of [-1,1])b.solid(.6+s*3.1,1,0,2.4,2.4,4)
 for(let i=0;i<6;i++)H.glow(b,.6+1.6*cos(i*1.1),1.2+1.4*sin(i*1.1),z-.05,.55,i);b.light(.6,1,1.5,{range:12,power:.8,color:'6fe0e6'})
 for(let i=0;i<30;i++){const a=i*2.4,r=q*lobe(a)+.9+.9*go(),p=[r*cos(a),r*sin(a)];if(abs(a%TAU-5.1)<.35)continue;i%3===0?F.meadow(b,...p,0,1.1,2,i):i%3===1?F.fern(b,...p,0,.9,i):F.shrub(b,...p,0,.5,i)}
 // A jetty of boards to sit on, with a lamp.
 b.at(3.2,-6.1,0,24,g=>{g.box(0,.6,.42,2.0,5.2,.1,'Wood','d9a878');g.solid(0,.6,0,2,5.2,.52);for(const x of [-.9,.9])for(const y of [-1.8,.6,3])g.box(x,y,0,.16,.16,.95,'Wood','8a5a38');P.lamp(g,.9,3,.95,.18,{range:8,power:1});g.at(0,-2.5,0,0,k=>P.stairs(k,0,0,0,1.8,.5,.6))})
}
function crags(b){
 for(const [i,[x,y,h,w]] of [[0,2.6,5.6,1.9],[-2.5,2.8,4.1,1.7],[2.6,2.9,3.7,1.6],[-4.4,1.6,2.5,1.4],[4.5,1.5,2.2,1.4],[-1.2,4.6,3.4,1.9],[1.7,4.7,2.9,1.8],[-3.7,4.2,2.2,1.5],[4.0,4.0,1.9,1.5],[-5.3,-.4,1.2,1.0],[5.4,-.5,1.1,1.1]].entries())stone(b,x,y,h,w,i+80,['e2c3a0','d3b08c','ecd0ae'][i%3])
 for(let i=0;i<30;i++){const a=i*2.4,r=2.6*sqrt(i/30);b.ball(r*cos(a),-1.6+r*.7*sin(a),.08,.16+.16*hash(i,2),i%3?'Ember':'Iron',i%3?'ffffff':'3a2c26',7,5)}b.lathe([[3.4,0],[3.4,.22],[3.1,.3],[2.8,.22],[2.8,0]],40,'Trim','d9b89a',{crease:40});
 // The nest on the highest crag, with a gilt egg, and low basking stones round the bed of embers.
 nest(b,0,2.6,body([1.9,1.52,5.6*.72],80)([0,0,1])[2]+5.6*.36-.28,1.35,1,'ffffff','Gold');for(let i=0;i<7;i++){const a=PI*(1.06+.88*i/6);b.at(4.1*cos(a),-1.4+3.2*sin(a),0,a*D,g=>{g.lathe([[.7,0],[.72,.2],[.6,.34],[0,.38]],18,'Trim','d9bd9a',{crease:50});g.solid(0,0,0,1.1,1.1,.36)})}b.solid(0,-1.6,0,5,4,.3);b.light(0,-1.6,1.2,{range:13,power:2.4,color:'ff8a3c'})
 for(let i=0;i<12;i++){const a=i*2.4,r=5.6+1.2*hash(i,3);i%2?F.shrub(b,r*cos(a),r*sin(a)*.9,0,.5,i+50):F.blooms(b,r*cos(a),r*sin(a)*.9,0,.6,i+50,['ff8a50','ffc27a','ff6f4e'][i%3])}
}
const tiers=[[7.4,.65],[5.4,1.3],[3.4,1.95]]
function hill(b){
 // Terraces of turf that climb to a perch; tall grass, poles with ribbons and chimes that say where the wind is.
 for(const [k,[r,z]] of tiers.entries())for(let i=0;i<round(r*8);i++){const a=i*2.4,q=r*(k<2?.74+.10*hash(i,k):.5+.3*hash(i,k));F.meadow(b,q*cos(a),q*sin(a),z,.75+.4*hash(i,3),[0,0,1,3][i%4],i+k*50)}
 nest(b,0,0,1.95,1.35,3,'cfe6ff');for(const [i,[x,y]] of [[-4,-2.6],[4.1,-2.4],[0,4.5]].entries())b.at(x,y,tiers[0][1]-.05,0,g=>{g.lathe([[.16,0],[.12,.3],[.08,4.6],[.12,4.7],[0,4.8]],10,'Wood','e0b88a',{crease:40});P.finial(g,0,0,4.7,.4);for(let k=0;k<3;k++)for(let j=0;j<5;j++){const s=j/5,e=(j+1)/5,f=t=>[.1+2.1*t,.3*sin(t*5+k+i),4.4-k*.32-.5*t*t+.12*sin(t*8)];const A=f(s),C=f(e);g.sheet([A,C,[C[0],C[1],C[2]-.16],[A[0],A[1],A[2]-.16]],'Cloth',['2f8f88','e9b44c','8a5ac2'][(k+i)%3])}for(let k=0;k<4;k++)g.bar([.22*cos(k*1.6),.22*sin(k*1.6),3.1],[.22*cos(k*1.6),.22*sin(k*1.6),2.5-.12*k],.05,.05,'Brass','ffffff');g.hoop([0,0,3.12],.24,.025,[1,0,0],[0,1,0],'Gold','ffffff',18,5);g.solid(0,0,0,.4,.4,4)})
}
function grove(b){
 for(let i=0;i<9;i++){const a=TAU*i/9+.2;if(i===7)continue;stone(b,5.6*cos(a),5.6*sin(a),1.6+.9*hash(i,6),.5,i+20);P.crystal(b,5.0*cos(a),5.0*sin(a),0,.2,'Aether')}
 for(let i=0;i<40;i++){const a=i*2.4,r=1.6+6.2*hash(i,8);if(abs(r-5.6)<.8)continue;H.glow(b,r*cos(a),r*sin(a),0,.45+.5*hash(i,9),i)}for(let i=0;i<26;i++){const a=i*2.4+1,r=2+5.8*hash(i,12);F.fern(b,r*cos(a),r*sin(a),0,.8+.4*hash(i,3),i)}
 // In the middle a spring under a hoop of silver, where what is shy comes to drink.
 const z=V.pool(b,0,0,1.5);P.crystal(b,0,0,1.7,.34,'Aether');b.hoop([0,0,1.7],1.0,.05,[1,0,0],[0,.3,.95],'Gold','ffffff',44,8,-PI*.35,PI*1.35);b.light(0,0,1.8,{range:13,power:1.8,color:'9ff0ff'});b.light(-4,3,1.2,{range:8,power:.9,color:'c9a0ff'})
}
const burrows=[[-4.6,1.4,3.1,20],[.2,3.4,3.8,0],[4.9,1.2,3.0,-25]]
function warren(b){
 // Low mounds with round doors, a small window, a chimney; each with its own bit of garden.
 for(const [i,[x,y,r,a]] of burrows.entries())b.at(x,y,0,a,g=>{const h=r*.86,d=r*.34,yf=-r*.84;g.box(0,yf+r*.22,-.2,d*2.9,r*.44,d*2.2+.2,'Ashlar','efe0bd',{chamfer:.12});for(let i=0;i<9;i++){const a=PI*(i+.5)/9,c=d*1.28;g.with([cos(a),0,-sin(a),c*cos(a), 0,1,0,yf-.02, sin(a),0,cos(a),d+.08+c*sin(a)],k=>k.box(0,0,-d*.2,d*.42,.26,d*.42,'Trim',T.trim,{chamfer:.04}))}
  g.solid(0,yf+r*.22,0,d*2.9,r*.44,d*2.2);g.with([1,0,0,0, 0,0,1,yf-.07, 0,-1,0,d+.08],k=>{k.lathe([[0,-.02],[d,-.02]],26,'Wood',['2f8f88','c9543e','e0a63e','5a72c2','8a5ac2'][i])});g.hoop([0,yf-.07,d+.08],d*1.04,.06,[1,0,0],[0,0,1],'Trim',T.trim,28,6);g.ball(d*.1,yf-.14,d+.08,.05,'Gold','ffffff',8,5)
  g.at(r*.3,r*.1,h*.92,0,k=>k.lathe([[.2,0],[.16,.7],[.22,.74],[.22,.84],[0,.8]],10,'Paint','c9764a',{crease:40}));for(let k=0;k<14;k++){const t=k*2.4,q=r*.6*sqrt(k/14),y=q*sin(t)+r*.25;F.meadow(g,q*cos(t),y,r*.95*(1-hypot(q*cos(t),y)**2/r/r/1.82)**1.25-.06,.35+.2*hash(k,i),k%4,k+i*20)}for(const s of [-1,1])F.blooms(g,s*(d*1.9),yf-.1,0,.42,k0(s,i),['f2a3cf','ffd27a','c79af0'][(i+(s>0?1:0))%3])})
 for(let i=0;i<9;i++){const a=i*.7;F.hedge(b,[6.6*cos(a+3.5),5.2*sin(a+3.5),0],[6.6*cos(a+3.95),5.2*sin(a+3.95),0],.4,.45,i+3)}
}
const k0=(s,i)=>i*3+(s>0?1:0)+70
// The tortoise: it has slept here so long that a tree has grown on its shell.
function tortoise(b){
 const SK='a9b27c',r=3.7,S0=(a,t)=>{const e=t*PI/2,q=r*cos(e)**.86;return [q*cos(a),q*sin(a)*1.18,.85+2.25*sin(e)**.92]}
 b.at(0,0,0,0,g=>g.lathe([[r*.94,.2],[r*1.07,.46],[r*1.10,.70],[r*.99,.92]],48,'Trim','b9925a',{crease:60}),[1,1.18,1]);b.at(0,0,0,0,g=>g.lathe(Array.from({length:12},(_,i)=>{const p=S0(0,i/11*.999);return [max(p[0]-.02,0),p[2]-.03]}),48,'Foliage','4a6a34',{crease:80}),[1,1.18,1])
 // Its shell: plates in three rows about a crown, each with the rings of its years, and moss in the seams.
 for(const [u,v,n,o] of [[.03,.34,15,0],[.34,.64,11,.5],[.64,.87,7,0]])for(let i=0;i<n;i++){const a0=TAU*(i+o)/n,a1=TAU*(i+o+1)/n,am=(a0+a1)/2,tm=(u+v)/2,c=['a8743c','c08a48','96683a','b57f42'][(i*7+n)%4],at=(k,h)=>[[-1,-.55],[-.55,-1],[.55,-1],[1,-.55],[1,.55],[.55,1],[-.55,1],[-1,.55]].map(([x,y])=>{const a=am+x*k*(a1-a0)/2,t=tm+y*k*(v-u)/2,p=S0(a,t),N=unit([p[0]/r/r,p[1]/r/r/1.39,(p[2]-.85)/5.1+.12]);return p.map((q,j)=>q+N[j]*h)});const rings=[[.95,-.06],[.93,.10],[.84,.17],[.80,.16],[.64,.24],[.60,.23],[.42,.29],[.38,.28],[.16,.32]];for(let k=0;k<rings.length-1;k++){const A=at(...rings[k]),C=at(...rings[k+1]),w=F.tone(c,[.62,.95,.7,1.08,.8,1.2,.9,1.3][k]);for(let j=0;j<8;j++){const m=(j+1)%8;b.face([A[j],A[m],C[m],C[j]],'Trim',w)}}b.face(at(...rings.at(-1)),'Trim',F.tone(c,1.3))}
 for(let i=0;i<60;i++){const n=i%2?11:15,t=i%2?.64:.34,a=TAU*(i+.5)/n*1.7+hash(i,4)*.2,p=S0(a,t+.02*(hash(i,2)-.5));F.clump(b,p[0],p[1],p[2]+.08,[.28,.28,.16],4,i+900,{mat:'Frond',size:.34,up:.8,least:-.1,tint:'cfe39a'})}
 F.tree(b,11,{kind:'pink',h:5.2,wide:1.1,at:[0,0,3.0]});for(let i=0;i<24;i++){const a=i*2.4,q=r*.55*sqrt(i/24),p=[q*cos(a),q*sin(a)*1.1,3.12-.45*(i/24)];i%3?F.blooms(b,...p,.34,i,['f2a3cf','fff0d8','c79af0'][i%3]):F.fern(b,...p,.45,i)}
 // The head on its folded neck, eyes shut; the feet; the tail.
 b.at(0,-r*1.18-.5,0,0,g=>{g.at(0,.35,.75,0,k=>k.ball(0,0,0,.75,'Trim',SK,16,10,.85));g.at(0,-.75,.62,0,k=>k.ball(0,0,0,.78,'Trim','c6cc98',20,12,.78),[.95,1.25,1]);g.at(0,-1.5,.42,0,k=>k.ball(0,0,0,.44,'Trim','d2d6a6',16,9,.7),[1.1,1,1]);for(const s of [-1,1]){g.hoop([s*.56,-1.12,.84],.17,.028,[0,.8,.1],[.25*s,.2,.9],'Iron','4a4a34',14,5,PI*1.05,PI*1.95);g.ball(s*.16,-1.9,.55,.04,'Iron','5a5a40',8,5)}g.hoop([0,-1.32,.40],.52,.025,[1,0,0],[0,-1,0],'Iron','6a6a4a',22,5,.15,PI-.15);for(let i=0;i<4;i++)F.meadow(g,-.3+.2*i,-.5,1.18,.22,i,i+3);g.solid(0,-.8,0,1.6,2.4,1.3)})
 for(const [x,y,a] of [[-2.75,-3.0,38],[2.75,-3.0,-38],[-2.7,3.4,140],[2.7,3.4,-140]])b.at(x,y,0,a,g=>{g.at(0,0,.42,0,k=>k.ball(0,0,0,.95,'Trim',SK,18,10,.62),[.9,1.25,1]);for(const s of [-.4,-.13,.13,.4])g.ball(s,-1.12,.2,.14,'Trim','efe4c0',8,5);g.solid(0,0,0,1.3,1.8,.9)});b.at(0,r*1.18+.3,.3,0,g=>g.ball(0,0,0,.35,'Trim',SK,10,7,.7),[.8,1.8,1])
 for(const a of [0,60,120])b.solid(0,0,0,r*1.15,r*2.15,2.4,{yaw:a})
}
// Lanterns that swim through the air of the isle like jellies in the sea: a bell of light and long soft arms.
// A lantern jelly of the air: a thin bell with eight ribs of light, a small lamp in it, four frilled arms and a ring of threads.
// The vertex shader beats it: what is over 0 is bell, what is under it trails.
function jelly(b,seed=1){
 const go=random(seed*19+1),tint=['bfeaff','ffc4e6','cfbcff'][seed%3],J='Jelly'
 const bell=[[.66,.0],[.72,.06],[.73,.20],[.68,.40],[.55,.60],[.34,.75],[.14,.82],[0,.835]]
 b.lathe(bell,40,J,tint,{crease:90});b.lathe([[.60,.07],[.52,.30],[.34,.50],[.14,.58],[0,.595]],32,J,tint,{crease:90})
 // Its skirt, in scallops.
 {const n=48,r=i=>.66+.05*cos(i*PI/3),z=i=>-.06-.045*cos(i*PI/3);for(let i=0;i<n;i++){const a=TAU*i/n,c=TAU*(i+1)/n;b.sheet([[.66*cos(a),.66*sin(a),0],[r(i)*cos(a),r(i)*sin(a),z(i)],[r(i+1)*cos(c),r(i+1)*sin(c),z(i+1)],[.66*cos(c),.66*sin(c),0]],J,tint)}}
 for(let i=0;i<8;i++){const a=TAU*i/8;F.tube(b,bell.slice(0,7).map(([r,z])=>[(r+.004)*cos(a),(r+.004)*sin(a),z+.004]),[.013,.013,.012,.011,.009,.007,.004],5,'ffffff','JellyLight')}
 b.ball(0,0,.40,.085,'JellyLight','ffffff',12,8)
 for(let i=0;i<4;i++){const a=TAU*(i+.5)/4,l=1.5+.5*go(),m=14,f=t=>{const s=.13+.10*sin(t*5+i*1.7)*t;return [s*cos(a+.5*t),s*sin(a+.5*t),.34-l*t]};for(let j=0;j<m;j++){const A=f(j/m),C=f((j+1)/m),w=k=>.13*(1-.75*k/m)*(1+.35*sin(k*2.1+i)),e=k=>[-sin(a+k*.3)*w(k),cos(a+k*.3)*w(k)],p=e(j),q=e(j+1);b.sheet([[A[0]-p[0],A[1]-p[1],A[2]],[A[0]+p[0],A[1]+p[1],A[2]],[C[0]+q[0],C[1]+q[1],C[2]],[C[0]-q[0],C[1]-q[1],C[2]]],J,tint)}}
 for(let i=0;i<14;i++){const a=TAU*i/14,l=1.3+1.5*go(),m=9,f=t=>{const s=.64*(1-.22*t)+.07*sin(t*6+i)*t;return [s*cos(a+.3*t),s*sin(a+.3*t),-.03-l*t]};F.tube(b,Array.from({length:m+1},(_,j)=>f(j/m)),Array.from({length:m+1},(_,j)=>.011*(1-.75*j/m)),3,i%2?tint:'ffffff',i%2?J:'JellyLight')}
}
// A board on a post with the mark of the garden it stands before.
function sign(b,n){b.bar([0,0,0],[0,0,1.5],.10,.10,'Wood','a87850');b.box(0,-.06,1.0,.95,.07,.62,'Wood','e0b88a',{chamfer:.03});P.disc&&b.with([1,0,0,0, 0,0,1,-.105, 0,-1,0,1.31],g=>{P.star(g,0,0,0,.22,{hi:['3f9a92','d9653e','e9b44c','8a5ac2','6f9c48'][n%5],lo:['236a68','8e3a24','a87428','55338c','456a2c'][n%5],points:[4,6,8,5,3][n%5]})});b.solid(0,0,0,.3,.3,1.5)}
module.exports={tiers,burrows,places,lodge,lagoon,crags,hill,grove,warren,tortoise,jelly,sign,nest,rock,stone}
