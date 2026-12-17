// The wild isles, where the magical beasts live, each a country of its own: a meadow with a great oak, a spring and an open
// byre; an old forest round a glade, with a hollow tree; a swamp that is crossed on boards, with a hut on piles and lights
// in its pools; and a volcano with a lake of fire, a stream that runs from it to the sea, caves to sleep in and a road to its
// rim. Bridges join them in a ring. Places are from the middle of an isle; its ground is at 0.
const P=require('./parts.cjs'),F=require('./flora.cjs'),S=require('./furnish.cjs'),V=require('./gardens.cjs'),H=require('./palmhouse.cjs'),Z=require('./beasts.cjs'),L=require('./land.cjs'),{theme:T}=require('./materials.cjs')
const {lerp,hash,random,unit,PI,TAU}=require('./core.cjs'),{sin,cos,abs,max,min,round,hypot,sqrt,atan2}=Math,{fbm,step}=L,D=180/PI
const ring=(n,r,f,o=0)=>{for(let i=0;i<n;i++){const a=TAU*(i+o)/n;f(r*cos(a),r*sin(a),a,i)}}
// How far a place is from a line of places, and how far along it (0 to 1) the nearest one lies.
const along=(p,x,y)=>{let d=1e9,t=0,run=0;const all=p.reduce((s,q,i)=>i?s+hypot(q[0]-p[i-1][0],q[1]-p[i-1][1]):0,0);for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1],X=b[0]-a[0],Y=b[1]-a[1],l=hypot(X,Y),u=max(0,min(1,((x-a[0])*X+(y-a[1])*Y)/(l*l))),e=hypot(x-a[0]-u*X,y-a[1]-u*Y);if(e<d){d=e;t=(run+u*l)/all}run+=l}return {d,t}}
const at=(p,t)=>{const l=p.map((q,i)=>i?hypot(q[0]-p[i-1][0],q[1]-p[i-1][1]):0),all=l.reduce((a,b)=>a+b,0);let s=t*all;for(let i=1;i<p.length;i++){if(s<=l[i]||i===p.length-1){const u=min(1,s/l[i]);return p[i].map((v,k)=>lerp(p[i-1][k],v,u))}s-=l[i]}}

// ---- The meadow.
function oak(b){
 b.at(0,0,0,0,g=>F.tree(g,21,{kind:'leaf',h:15,wide:1.22,pads:30,n:40}));b.solid(0,0,0,2,2,6);for(const a of [20,110,200,290])V.seat(b,0,0,4.1,a,a+54);ring(7,3.1,(x,y,a,i)=>i%2?F.fern(b,x,y,0,.7,i):F.blooms(b,x,y,0,.45,i+20,['fff0d8','ffd27a','c79af0'][i%3]))
 for(const [x,y,z,s] of [[3.4,1.6,4.9,1],[-3.1,2.2,5.3,-1],[.8,-3.6,5.1,1]])b.at(x,y,z,s*40,g=>P.hanging(g,0,0,0,1.1,.32,{light:s>0}))
}
// A spring in the grass, its rim of field stones, where what is shy comes to drink.
function spring(b){
 const go=random(17),lobe=a=>1+.17*sin(2*a+1)+.08*sin(3*a),r=5,z=V.pool(b,0,0,r,{lobe})
 ring(26,1,(x,y,a,i)=>{const q=r*lobe(a)+.5+.5*go();if(abs(a-4.7)<.4)return;i%4===0?Z.rock(b,q*x,q*y,.05,[.5+.3*go(),.45,.3+.2*go()],i+300,'e8dcc4'):i%2?F.fern(b,q*x,q*y,0,.8,i):F.meadow(b,q*x,q*y,0,1,i%4,i)})
 for(let i=0;i<16;i++){const a=go()*TAU,q=r*.85*sqrt(go());V.lily(b,q*lobe(a)*cos(a),q*lobe(a)*sin(a),z,.22+.22*go(),go()*360,'7fab50');if(i%5===0)V.lotus(b,q*cos(a),q*sin(a),z+.03,1,'fff4f8')}
 Z.rock(b,-.4,2.2,.2,[1.5,1.1,1.5],311,'efe2c8');Z.rock(b,1.4,2.8,.1,[1.0,.9,1.0],312,'e8dcc4');P.crystal(b,-.3,2.1,2.1,.26,'Aether');b.light(-.3,1.6,1.6,{range:9,power:1.2,color:'9ff0ff'})
}
// The byre: four wide stalls under one roof, open to the south, with hay, a trough and lamps. Nothing shuts it.
function byre(b){
 const X=8.4,Y=3,h=3.5;b.face([[-X-.5,-Y-1.2,.04],[X+.5,-Y-1.2,.04],[X+.5,Y+.2,.04],[-X-.5,Y+.2,.04]],'Paving','fff0d6');b.solid(0,-.5,-1,2*X+1,2*Y+1.6,1.04)
 const bays=Array.from({length:4},(_,i)=>P.open((i+.5)*2*X/4,3.1,0,1.75,{n:20,rise:1.3}))
 b.at(-X,-Y,0,0,g=>{P.wall(g,0,2*X,0,h,bays,{t:.45,back:true,inner:'Ashlar',innerTint:'fff3da'});for(const q of bays)P.surround(g,q,{sill:false,w:.2,feet:false});P.crown(g,[[0,0,h-.45],[2*X,0,h-.45]],.7,{closed:false})
  for(let i=0;i<=4;i++){const u=max(.25,min(2*X-.25,i*2*X/4));g.solid(u,.22,0,.95,.5,h);if(i%2===0)P.sconce(g,u,2.2,{light:i===2})}})
 for(const [x,y,a,l] of [[X,-Y,90,2*Y],[X,Y,180,2*X],[-X,Y,-90,2*Y]])b.at(x,y,0,a,g=>{const q=l>10?[2.1,6.3,10.5,14.7].map(u=>P.open(u,.9,1.5,2.2)):[P.open(l/2,1.1,1.3,2.1)];P.wall(g,0,l,0,h,q,{t:.45,back:true,inner:'Ashlar',innerTint:'fff3da'});for(const e of q)P.window(g,e,{frame:'2c6f62'});P.plinth(g,[[0,0,0],[l,0,0]],.5,.12,'ecd6ac',false);P.crown(g,[[0,0,h-.45],[l,0,h-.45]],.7,{closed:false});g.solid(l/2,.22,0,l,.45,h);F.ivy(g,l*.2,0,.2,1.6,3,round(l)+a,{climb:true})})
 // Its roof: two slopes of tile on rafters.
 const O=.55,r=2.3,e=h+.02,up=s=>[[-X-O,s*(Y+O),e-.12],[X+O,s*(Y+O),e-.12],[X+O,0,e+r],[-X-O,0,e+r]];for(const s of [-1,1]){const q=up(s);b.face(s<0?q:q.slice().reverse(),'Barrel','d98a5e');const n=q.map(p=>[p[0],p[1],p[2]-.16]);b.face(s<0?n.slice().reverse():n,'Wood','c99a6c')
  b.face(s<0?[n[0],n[1],q[1],q[0]]:[n[1],n[0],q[0],q[1]],'Wood','a87850');for(const x of [-1,1]){const k=x<0?[q[0],q[3],n[3],n[0]]:[q[1],q[2],n[2],n[1]];b.face((x<0)===(s<0)?k:k.slice().reverse(),'Wood','a87850')}}
 for(const s of [-1,1]){const q=[[s*X,-Y,h],[s*X,Y,h],[s*X,0,h+r*Y/(Y+O)-.05]];b.face(s>0?q:q.slice().reverse(),'Ashlar','f6e6c0');const i=q.map(p=>[p[0]-s*.4,p[1],p[2]]);b.face(s>0?i.slice().reverse():i,'Ashlar','e8d6b2')}b.bar([-X-O,0,e+r+.04],[X+O,0,e+r+.04],.26,.22,'Barrel','c9764a');for(let i=0;i<5;i++)b.box(-X+.3+i*(2*X-.6)/4,0,h-.1,.2,2*Y-.4,.22,'Wood','a87850')
 for(const s of [-1,1])P.finial(b,s*(X+O-.1),0,e+r+.1,.7)
 // Stalls: rails of wood between them, hay in each, a manger along the back.
 for(let i=1;i<4;i++){const x=-X+i*2*X/4;for(const z of [.55,1.05])b.box(x,.7,z,.1,3.6,.12,'Wood','c99a6c');b.box(x,-1.1,0,.16,.16,1.35,'Wood','8a5a38');b.solid(x,.7,0,.2,3.7,1.3)}
 for(let i=0;i<4;i++){const x=-X+(i+.5)*2*X/4;b.box(x,Y-.75,.45,3.2,.6,.42,'Wood','d9a878',{chamfer:.03});b.solid(x,Y-.75,0,3.2,.7,.9);F.clump(b,x,Y-.75,.92,[1.2,.28,.16],16,i+610,{mat:'Frond',size:.5,up:1,least:0,tint:'fff0a8'});F.clump(b,x+.4,.3,.08,[1.3,1.1,.16],20,i+640,{mat:'Frond',size:.7,up:1,least:0,tint:'f6dd8a'})}
 for(const [x,s] of [[-X-1.6,1],[X+1.7,2]]){b.at(x,-Y+.6,0,0,g=>{for(const [u,v,w] of [[0,0,0],[.95,.1,0],[.5,.05,.72]])g.at(u*s*.8,v,w,s*20,k=>k.lathe([[0,0],[.52,0],[.55,.1],[.55,.62],[.5,.7],[0,.7]],18,'Cloth','e8cf7e',{crease:40}));g.solid(.5,0,0,1.8,1.2,1.3)})}
}
// What is left of an older house: three arches that stand alone in the grass, with roses on them.
function ruin(b){
 b.at(-5.2,0,0,0,g=>{const q=[1.9,5.2,8.5].map(x=>P.open(x,2.2,-.4,2.1));P.wall(g,0,10.4,-.4,3.75,q,{t:.6,back:true});g.at(0,.6,0,0,k=>{});for(const e of q){P.voussoirs(g,e,{w:.4,count:15,proud:.07});g.at(0,.6,0,180,k=>P.voussoirs(k,{...e,x:-e.x},{w:.4,count:15,proud:.07}))}g.sweep([[0,-.02,3.75],[10.4,-.02,3.75]],[[0,0],[.1,.04],[.1,.2],[-.72,.2],[-.72,0]],'Trim',T.trim);for(const x of [.4,3.55,6.85,10])g.solid(x,.3,0,.85,.6,3.7)
  F.ivy(g,1,0,3.7,2,2.6,71,{bloom:'ffd0de'});F.ivy(g,8.8,0,3.8,2.4,3.2,72,{bloom:'fff0d8'});g.at(0,.6,0,180,k=>F.ivy(k,-5,0,3.8,3,2.4,73,{}))})
 for(const [x,y,s,i] of [[6.6,-.8,.8,1],[7.4,.9,.55,2],[-6.5,.7,.7,3]])b.at(x,y,-.1,i*37,g=>{g.box(0,0,0,s*1.3,s,s*.8,'Ashlar','f3e2bd',{chamfer:.06});g.solid(0,0,0,s*1.3,s,s*.8)})
}

// ---- The forest.
// A tree so old that it is hollow: one goes in by a cleft between its roots, and a lamp burns inside.
function hollow(b){
 const R=2.35,r=1.75,h=5.4,wood='c9ab86',A=-90+38,B=270-38,out=[[R*1.35,-.3],[R*1.08,.8],[R,2.3],[R*.97,2.9]],inn=[[r*1.1,-.2],[r,.8],[r*.97,2.9]]
 b.lathe(out,40,'Bark',wood,{from:A,to:B,crease:80});b.lathe(inn,32,'Bark','8a6a4a',{from:A,to:B,inside:true,crease:80});b.lathe([[R*.97,2.9],[R*.92,4.2],[R*.72,h],[1.0,h+1.4]],40,'Bark',wood,{crease:80});b.lathe([[r*.97,2.9],[r*.8,4.4],[0,5.2]],32,'Bark','7a5a3e',{inside:true,crease:80})
 {const n=14,f=i=>{const a=(B+(A+360-B)*i/n)/D;return a};for(let i=0;i<n;i++){const a=f(i),c=f(i+1),o=q=>[R*.97*cos(q),R*.97*sin(q),2.9],m=q=>[r*.97*cos(q),r*.97*sin(q),2.9];b.face([o(a),m(a),m(c),o(c)],'Bark','a98a68')}for(const [a,s] of [[A,1],[B,-1]]){const t=a/D,q=[[R*1.3,-.2],[r*1.08,-.2],[r*.97,2.9],[R*.97,2.9]].map(([k,z])=>[k*cos(t),k*sin(t),z]);b.face(s>0?q:q.slice().reverse(),'Bark','b89a78')}}
 const go=random(77);ring(11,1,(x,y,a,i)=>{if(abs(((a*D+90+540)%360)-180)<40)return;const l=4.2+2.4*go(),w=.55+.25*go(),k=a+.3*(go()-.5);F.tube(b,[[R*.8*x,R*.8*y,1.5],[R*1.35*x,R*1.35*y,.65],[l*.7*cos(k),l*.7*sin(k),.22],[l*cos(k),l*sin(k),-.3]],[w,w*.85,w*.5,w*.12],8,wood);b.solid(R*1.5*x,R*1.5*y,0,1.2,1.2,.8)})
 b.at(0,0,h-.2,0,g=>F.tree(g,33,{kind:'leaf',h:13,wide:1.32,pads:30,n:38}));ring(20,(R+r)/2,(x,y,a)=>{if(abs(((a*D+90+540)%360)-180)<40)return;b.solid(x,y,0,.8,.8,3,{yaw:a*D})})
 P.disc(b,0,0,.03,0,r*1.05,'Wood','d9a878',28);V.seat(b,0,0,r*.72,35,145);P.hanging(b,0,0,4.4,1.5,.34,{});b.light(0,0,2.2,{range:8,power:1.4,color:'ffc67a'});for(let i=0;i<9;i++)H.glow(b,(R+.9+i%3*.5)*cos(i*.62+.1),(R+.9+i%3*.5)*sin(i*.62+.1),0,.5+.3*hash(i,2),i);for(let i=0;i<10;i++){const a=i*.6+2.9;F.fern(b,(R+1.6)*cos(a),(R+1.6)*sin(a),0,.8,i+40)}
}
// A glade with a still pool in a ring of stones; light falls into it.
function glade(b){
 const z=V.pool(b,0,0,2.4,{lobe:a=>1+.1*sin(3*a)});ring(9,5.6,(x,y,a,i)=>{if(i===6||i===2)return;Z.stone(b,x,y,1.5+1.1*hash(i,6),.55,i+420,'dfe4cc');F.clump(b,x,y,1.3+.9*hash(i,6),[.5,.45,.25],9,i+430,{size:.42,up:.9,least:0,tint:'dcecb0'})})
 for(let i=0;i<26;i++){const a=i*2.4,r=3.1+3.6*hash(i,8);if(abs(r-5.6)<.8)continue;i%3?H.glow(b,r*cos(a),r*sin(a),0,.4+.5*hash(i,9),i):F.fern(b,r*cos(a),r*sin(a),0,.9,i)}V.lotus(b,.4,.2,z+.03,2.2,'e9d4ff');V.lily(b,-.9,.6,z,.5,20,'7fab50');b.light(0,0,1.8,{range:12,power:1.5,color:'b8f0c8'})
}
// A den under great stones that lean together, dry inside, with a bed of leaves.
function den(b){
 for(const [x,y,z,r,i] of [[-2.6,.4,1.2,[1.5,2.6,2.4],1],[2.6,.2,1.1,[1.5,2.5,2.3],2],[0,.6,3.5,[3.4,2.6,1.1],3],[0,3.0,1.1,[2.6,1.2,2.2],4],[-3.9,-1.4,.5,[1.1,1.0,1.1],5],[4.0,-1.2,.4,[1.2,1.0,.9],6]])Z.rock(b,x,y,z,r,i+500,['dfe0c8','d0d4b8','e6e6d0'][i%3])
 for(const [x,y,w,d,h] of [[-2.7,.3,2.2,4,3],[2.7,.2,2.2,4,3],[0,3,4.6,1.6,3],[-3.9,-1.4,1.8,1.6,1.4],[4,-1.2,1.9,1.6,1.2]])b.solid(x,y,0,w,d,h)
 for(const [x,y,z,s] of [[-1.6,-.4,4.4,.9],[1.4,.8,4.5,1.1],[.2,-1.2,4.3,.7],[-2.8,1.2,3.3,.8],[2.9,1.0,3.2,.8]])F.clump(b,x,y,z,[s*1.4,s*1.2,s*.35],18,round(x*9)+560,{size:.6,up:.9,least:-.3,droop:.35,tint:'dcecb0'});F.ivy(b,.4,-1.8,3.9,3.2,1.5,570,{n:16});F.clump(b,0,.7,.05,[1.4,1.4,.15],24,571,{mat:'Frond',size:.6,up:1,least:0,tint:'e8cf8e'});b.light(0,.6,1.6,{range:5,power:.5,color:'ffd08a'})
}
// A trunk that fell long ago, with a garden on its back.
function log(b){
 F.tube(b,[[-5.4,-.5,.75],[-2,.1,.85],[2,.2,.8],[5.2,-.3,.72]],[.95,.88,.8,.72],14,'b89a78');for(const [x,s] of [[-5.4,-1],[5.2,1]])b.with([0,0,s,x, 0,1,0,s<0?-.5:-.3, 1,0,0,s<0?.75:.72],g=>P.disc(g,0,0,.0,0,s<0?.94:.71,'Wood','e0b88a',18));b.solid(0,0,0,10.8,1.7,1.6)
 for(let i=0;i<13;i++){const x=-4.8+i*.8;i%3===0?F.fern(b,x,.1,1.5,.6,i+600):i%3===1?H.glow(b,x,-.5,1.25,.32,i):F.clump(b,x,.15,1.55,[.6,.5,.2],9,i+620,{size:.4,up:.9,least:0,tint:'dcecb0'})}
}

// ---- The swamp. Its water stands at BOG; what is lower is drowned.
const BOG=-.62
// The boards that cross it: the line of each, and the places that stay dry.
const boards=[[[31,-8],[22,-6],[12,-10],[2,-6],[-8,-9],[-20,-4],[-27,4]],[[2,-6],[4,6],[-2,16],[-4,32]],[[-27,4],[-20,14],[-10,17],[-2,16]]]
const islets=[[14,10,8],[-21,-15,10.5],[-24,22,6],[16,-22,6.5],[30,-9,5],[-4,33,5]]
function bogHeight(x,y){
 let dry=0;for(const [a,b,r] of islets)dry=max(dry,1-step(r*.7,r*1.15,hypot(x-a,y-b)));const n=fbm(x/9+3,y/9,301,3),rim=step(26,36,hypot(x*.9,y*1.02))
 return lerp(-1.16*step(.30,.62,n),.12,max(dry,rim))
}
function planks(b){
 // Boards on piles, a hand over the water, with lamps at the bends. They run on for a little where they cross.
 for(const [n,p] of boards.entries())for(let i=0;i<p.length-1;i++){const a=p[i],c=p[i+1],l=hypot(c[0]-a[0],c[1]-a[1]),yaw=atan2(c[1]-a[1],c[0]-a[0])*D,z=.16+n*.012
  b.at(a[0],a[1],0,yaw,g=>{const m=round(l/.34);for(let k=0;k<m;k++)g.box((k+.5)*l/m,.04*(hash(i,k,n)-.5),z-.08+.012*hash(k,i),l/m-.035,2.0+.12*(hash(k,n,i)-.5),.08,'Wood',['d9a878','c99a6c','e0b88a','cfa074'][floor4(hash(k,i,n))],{chamfer:0});for(const s of [-.75,.75])g.box(l/2,s,z-.22,l+.5,.14,.14,'Wood','8a5a38');g.solid(l/2,0,z-1,l+.9,2.0,1)
   for(let k=0;k<=round(l/3.2);k++)for(const s of [-.86,.86]){const u=k*l/max(1,round(l/3.2));g.lathe([[.1,-2.8],[.09,z+.02]],8,'Wood','7a5236')}})
  b.at(a[0],a[1],0,yaw,g=>{for(const u of [.2,.5,.8])for(const s of [-.94,.94])g.at(u*l,s,0,0,k=>k.lathe([[.1,-2.6],[.09,z+(u===.5&&s>0&&i%2===0?1.25:.1)],[0,z+(u===.5&&s>0&&i%2===0?1.3:.14)]],8,'Wood','7a5236'));if(i%2===0)P.lamp(g,.5*l,.94,z+1.3,.17,{light:n<2||i===0,range:8,power:.9})})}
 // Where two of them meet, a landing.
 for(const [x,y] of [...new Map(boards.flatMap(p=>p).map(q=>[q.join(),q])).values()]){b.at(x,y,0,18,g=>{for(let k=0;k<7;k++)g.box(0,-1.2+k*.4,.145,2.5,.37,.08,'Wood',['d9a878','c99a6c','e0b88a'][k%3],{chamfer:0})});b.solid(x,y,-.8,2.2,2.2,1.02,{yaw:18})}
}
const floor4=v=>min(3,Math.floor(v*4))
// The water: where the ground lies under it. `low(x, y)` says so.
function bog(b,low){
 const q=1.25;for(let i=-36;i<36;i++)for(let j=-34;j<34;j++){const c=[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>[(i+u)*q,(j+v)*q]);if(!c.some(([x,y])=>low(x,y)))continue;b.face(c.map(([x,y])=>[x,y,BOG]),'Bog','ffffff')}
}
// What lives on and over it: lilies, lights, great mushrooms, and stumps with moss.
function bogLife(b,wet){
 const go=random(91);let n=0;for(let i=0;i<1500&&n<150;i++){const x=(go()-.5)*70,y=(go()-.5)*64;if(!wet(x,y))continue;n++;const s=.35+.6*go();V.lily(b,x,y,BOG+.01,s,go()*360,['5f8c44','6f9c48','4f7c50','7fab50'][i%4]);if(n%6===0)V.lotus(b,x+.2,y,BOG+.04,1.4+.8*go(),['ffd3ea','e9d4ff','bfeaff'][n/6%3])}
 n=0;for(let i=0;i<2500&&n<34;i++){const x=(go()-.5)*66,y=(go()-.5)*60,q=min(...boards.map(p=>along(p,x,y).d));if(q<2.1||wet(x,y)!==(n%3===0))continue;n++;H.glow(b,x,y,wet(x,y)?BOG-.3:bogHeight(x,y),1.1+1.9*go()**2,n+30);if(n%6===0)b.light(x,y,1,{range:9,power:.9,color:n%4?'7fe8e0':'c9a0ff'})}
}
// A round hut on piles, to study from: open all round, a table under a roof of reeds.
function hut(b){
 const z=.16,R=3.3;P.disc(b,0,0,z,0,R+.5,'Wood','d9a878',36);b.lathe([[R+.5,z-.22],[R+.5,z]],36,'Wood','a87850');ring(8,1.35,(x,y,a)=>b.solid(x,y,-.84,2.9,3,1,{yaw:a*D}),.5);b.solid(0,0,-.84,6,6,1)
 ring(8,R,(x,y,a,i)=>{b.at(x,y,0,0,g=>g.lathe([[.13,-2.8],[.12,2.9]],10,'Wood','8a5a38'));if(i!==5&&i!==1){const c=TAU*(i+1.5)/8;for(const h of [.5,.95])b.bar([x,y,z+h],[R*cos(c),R*sin(c),z+h],.09,.07,'Wood','c99a6c');b.solid((x+R*cos(c))/2,(y+R*sin(c))/2,z,2.6,.2,1.1,{yaw:(a+PI/8)*D+90})}},.5)
 b.lathe([[R+.9,2.55],[R+.95,2.7],[2.7,3.6],[1.3,4.8],[.35,5.7],[0,5.9]],24,'Cloth','cdb070',{crease:60});b.lathe([[R+.9,2.55],[0,5.2]],24,'Wood','a87850',{inside:true});P.finial(b,0,0,5.7,.8);F.ivy(b,1.4,-2.2,3.6,2,1.4,88,{n:10})
 b.at(0,.3,z,0,g=>g.life(e=>{S.study(e);for(const s of [-1,1])for(const u of [-.85,.85])e.at(s*.95,u,0,s*-90,S.chair)},1.1));P.hanging(b,0,0,4.9,1.8,.36,{});b.light(0,0,2.5,{range:9,power:1.6,color:'ffcf8a'});b.at(-1.9,1.7,z,30,g=>g.life(S.easel,1.1))
}

// ---- The volcano. Its cone, the lake in its crater, the stream that leaves it, and the road that climbs to its rim.
const cone=[4,7],BASE=26,RIM=8.2,HIGH=15,LAKE=12.6
const stream=[[2,1.5,12.1],[-1,-5,9.4],[1.5,-12,5.4],[-3,-19,2.0],[-1,-26,-.35],[-5,-31,-.6],[-5,-36.2,-.8]]
const road=Array.from({length:43},(_,i)=>{const t=i/42,a=(188-236*t)/D,r=lerp(29.5,9.9,t**.92);return [cone[0]+r*cos(a),cone[1]+r*sin(a),14.4*t**1.05]})
function coneHeight(x,y){
 const dx=x-cone[0],dy=y-cone[1],r=hypot(dx,dy),a=atan2(dy,dx),R=BASE*(1+.07*sin(3*a+1)+.05*sin(5*a)),rib=abs(2*fbm(a*2.6+9+(a>3?0:0),r/19,331,3)-1)
 const flank=r<RIM?HIGH:HIGH*max(0,1-(r-RIM)/(R-RIM))**1.28,inside=LAKE-1.5+(HIGH-LAKE+1.5)*step(RIM-3.4,RIM-.2,r)
 let z=r<RIM?min(flank,inside):flank;if(r>RIM&&r<R)z+=1.5*(rib-.45)*step(0,.25,(R-r)/(R-RIM))*step(0,.2,(r-RIM)/(R-RIM))+.8*(fbm(x/3,y/3,341,2)-.5);z+=.5*(fbm(x/6,y/6,343,2)-.5)
 // The road is cut into the flank, the stream deeper than both.
 const q=along(road,x,y);if(q.d<4)z=lerp(at(road,q.t)[2],z,step(1.6,4,q.d))
 const s=along(stream,x,y);if(s.d<4.6){const w=at(stream,s.t)[2];z=s.d<1.9?w-.75:lerp(w-.75,max(z,w+.35),step(1.9,3.1,s.d))}
 return z
}
const lava=(b,q,uv)=>b.face(q,'Lava','ffffff',{uv})
function fire(b,ground){
 // The lake: rings about the middle of the crater, so that its skin is drawn round.
 const [X,Y]=cone,n=48;for(const [r0,r1] of [[0,2.5],[2.5,5],[5,RIM+.4]])for(let i=0;i<n;i++){const p=(r,k)=>[X+r*cos(TAU*k/n),Y+r*sin(TAU*k/n),LAKE-.35],q=[p(r0,i),p(r1,i),p(r1,i+1),p(r0,i+1)].slice(r0?0:1);lava(b,r0?q:[p(0,0),p(r1,i),p(r1,i+1)],(r0?q:[p(0,0),p(r1,i),p(r1,i+1)]).map(v=>[v[0]/6,v[1]/6]))}
 // The stream, in short lengths down its bed, and where it goes over the shore.
 const m=64,w=2.35,c=Array.from({length:m+1},(_,i)=>at(stream,i/m)),N=c.map((p,i)=>{const a=c[max(0,i-1)],e=c[min(m,i+1)],l=hypot(e[0]-a[0],e[1]-a[1]);return [-(e[1]-a[1])/l,(e[0]-a[0])/l]});let run=0
 for(let i=0;i<m;i++){const l=hypot(...c[i+1].map((v,k)=>v-c[i][k])),q=(k,s)=>[c[k][0]+N[k][0]*s*w,c[k][1]+N[k][1]*s*w,c[k][2]-.12];for(const [s,t] of [[-1,-.33],[-.33,.33],[.33,1]])lava(b,[q(i,t),q(i,s),q(i+1,s),q(i+1,t)],[[t,run],[s,run],[s,run+l],[t,run+l]].map(([u,v])=>[u*w/6,-v/6]));run+=l}
 // Over the shore it falls in a curtain that follows the rock, and goes under the sea.
 {const [x0,y0]=c[m],[dx,dy]=[N[m][1],-N[m][0]].map((v,k)=>k?-abs(v):v);let z=c[m][2]-.12,A=null;for(let i=0;i<=22;i++){const s=i*.5,x=x0,y=y0-s,h=max(...[-1,-.5,0,.5,1].map(u=>ground(x+u*w,y)));z=i?min(z-.03,max(h+.22,-8.6)):z;const B=[-1,-.33,.33,1].map(u=>[x+u*w*(1+.02*i),y+.18*u*u,z-(1-u*u)*-.12]);if(A)for(let k=0;k<3;k++)lava(b,[A[k+1],A[k],B[k],B[k+1]],[[k+1,run],[k,run],[k,run+.6],[k+1,run+.6]].map(([u,v])=>[(u*.66-1)*w/6,-v/6]));A=B;run+=.6}}
 for(const t of [.02,.2,.42,.62,.8])b.light(...at(stream,t).map((v,k)=>k===2?v+1.6:v),{range:15,power:3,color:'ff7a2c'});b.light(X,Y,LAKE+2.5,{range:22,power:6,color:'ff7a2c'})
 // Nobody walks into it.
 ring(24,RIM-1.6,(x,y,a)=>b.solid(X+x,Y+y,LAKE-2,1,2*PI*(RIM-1.6)/24*1.1,5,{yaw:a*D}));for(let i=0;i<m;i+=2){const t=i/m;if(t>CROSS[0]&&t<CROSS[1])continue;const p=c[i],e=c[min(m,i+2)];b.solid((p[0]+e[0])/2,(p[1]+e[1])/2,(p[2]+e[2])/2-1,hypot(e[0]-p[0],e[1]-p[1])+.3,4.4,2.9,{yaw:atan2(e[1]-p[1],e[0]-p[0])*D})}
}
// Where the round walk goes over the stream, as shares of its length.
const CROSS=[.70,.82],over=at(stream,.76)
function slab(b){ // a bridge of one dark arch, along x
 const l=4.4,n=14,z=t=>.1+.95*sin(PI*t),Q=(i,y,e)=>[lerp(-l,l,i/n),y,z(i/n)+e];for(let i=0;i<n;i++){const N=k=>unit([-(z((k+.5)/n)-z((k-.5)/n))*n/(2*l),0,1]);b.face([Q(i,-1.5,0),Q(i+1,-1.5,0),Q(i+1,1.5,0),Q(i,1.5,0)],'Paving','8a7c80',{normals:[N(i),N(i+1),N(i+1),N(i)]});b.face([Q(i,1.5,-.42),Q(i+1,1.5,-.42),Q(i+1,-1.5,-.42),Q(i,-1.5,-.42)],'Ashlar','6a5c60');for(const s of [-1,1]){const y=s*1.5,q=[Q(i,y,-.42),Q(i+1,y,-.42),Q(i+1,y,0),Q(i,y,0)];b.face(s<0?q:q.slice().reverse(),'Ashlar','7a6c70');b.bar([...Q(i,y,.16)],[...Q(i+1,y,.16)],.28,.32,'Trim','8a7a7c')}const a=Math.atan2(z((i+1)/n)-z(i/n),2*l/n);b.at(lerp(-l,l,(i+.5)/n),0,z((i+.5)/n),-90,g=>g.solid(0,0,-.5,3,2*l/n+.16,.5,{pitch:a*D}))}
 for(const s of [-1,1]){b.solid(0,s*1.5,0,2*l,.3,2.1);for(const x of [-l,l]){b.box(x,s*1.5,-.6,.6,.6,1.75,'Ashlar','7a6c70',{chamfer:.06});P.lamp(b,x,s*1.5,1.15,.17,{light:s>0,range:7})}}
}
// Columns of basalt: six sides, close together, the tallest in the middle.
function columns(b,r,h,seed){
 const s=.52,go=random(seed*41);for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++){const x=s*sqrt(3)*(i+j/2),y=s*1.5*j,d=hypot(x,y)/r;if(d>1||hash(i,j,seed)>1.25-d*.5)continue;const t=h*(1-.78*d**1.4)*(.82+.3*hash(i,j,seed+1));b.at(x,y,-.6,30,g=>{g.lathe([[s*.985,0],[s*.985,t+.52],[s*.92,t+.6],[0,t+.6]],6,'Rock',F.tone(['6a5c68','5c5060','786a72'][floor4(hash(i,j,seed+2))%3],.9+.2*go()),{facet:true,crease:5})});if(d>.55||t<1.2)b.solid(x,y,0,s*1.7,s*1.7,t)}b.solid(0,0,0,r*1.15,r*1.15,h*.8)
}
// The phoenix' place: a stair of columns with a gilt nest on the highest.
function perch(b){columns(b,3.6,7.2,5);b.at(0,0,0,0,g=>{g.lathe([[1.15,6.0],[1.35,7.7],[0,7.75]],6,'Rock','6a5c68',{facet:true});Z.nest(g,0,0,7.75,1.5,1,'ffd27a','Gold')});for(let i=0;i<14;i++){const a=i*2.4;F.blooms(b,(4.4+.8*hash(i,2))*cos(a),(4.4+.8*hash(i,2))*sin(a),0,.5,i+700,['ff8a50','ffc27a','ff6f4e'][i%3])}b.light(0,-1.2,8.6,{range:10,power:1.2,color:'ffb04a'})}
// Caves for the young of dragons: vaults of dark stone with warm beds of embers and gold.
function caves(b){
 const dark=['6e6068','5e525c','7c6e74'];for(const [k,[x,y,a,s]] of [[-5.2,.6,14,1],[2.6,1.4,-6,1.25],[9.2,-1.2,-26,.85]].entries())b.at(x,y,0,a,g=>{
  for(const [X,Y,Z0,r,i] of [[-2.3,.8,1.0,[1.1,2.4,2.1],1],[2.3,.8,1.0,[1.1,2.4,2.0],2],[0,1.0,3.2,[2.9,2.5,1.0],3],[0,3.2,1.0,[2.6,1.1,2.3],4],[-3.1,-.8,.4,[.8,.8,.9],5],[3.2,-.7,.4,[.9,.8,.8],6],[-.9,2.2,4.3,[1.4,1.2,1.1],7]])Z.rock(g,X,Y,Z0,r,i+k*10+800,dark[(i+k)%3])
  for(let i=0;i<16;i++){const t=i*2.4,q=1.15*sqrt(i/16);g.ball(q*cos(t),1.3+q*sin(t)*.8,.06,.13+.1*hash(i,k),i%3?'Ember':'Iron',i%3?'ffffff':'3a2c26',7,5)}Z.nest(g,0,1.3,.12,1.25,k===1?3:1,['ff9a6a','9fe0c8','c9a0ff'][k],'Trim');for(let i=0;i<12;i++)g.ball(1.5*cos(i*1.9),.3+.5*sin(i*2.3),.05,.07,'Gold','ffffff',6,4)
  g.light(0,.6,1.4,{range:8,power:1.5,color:'ff8a3c'});for(const [X,Y,w,d,h] of [[-2.3,.8,1.9,4.2,3],[2.3,.8,1.9,4.2,3],[0,3.2,4.4,1.6,3],[-3.1,-.8,1.3,1.3,1.2],[3.2,-.7,1.4,1.3,1.1]])g.solid(X,Y,0,w,d,h)},s)
}
// At the end of the road: a round terrace in the rim, with a glass to look into the fire and over the sea.
function lookout(b){
 b.lathe([[2.9,-2.2],[2.9,0],[2.75,.05]],36,'Ashlar','7a6c70',{crease:30});P.disc(b,0,0,.05,0,2.75,'Paving','9a8c8c',36);P.star(b,0,0,.06,2.0,{hi:'e07a3c',lo:'8a3a24'});b.solid(0,0,-1,4.6,4.6,1.05);b.solid(0,0,-1,4.6,4.6,1.05,{yaw:45})
 ring(16,2.6,(x,y,a,i)=>{if(i>3&&i<8)return;const c=TAU*(i+1)/16;b.bar([x,y,.85],[2.6*cos(c),2.6*sin(c),.85],.2,.14,'Trim','a08e8c');b.box(x,y,.05,.16,.16,.78,'Trim','8a7a7c');b.solid((x+2.6*cos(c))/2,(y+2.6*sin(c))/2,0,.3,1.15,1.3,{yaw:(a+PI/16)*D})});b.at(.9,-.9,.05,-40,g=>g.life(S.globe,1.1))
}

// ---- The frost. A peak with shelves, a pond that is frozen over, an arch and a cave of ice, firs under snow.
const peak=[-13,13]
function frostHeight(x,y){
 const dx=x-peak[0],dy=y-peak[1],r=hypot(dx,dy),a=atan2(dy,dx),R=21*(1+.12*sin(3*a+.6)+.08*sin(5*a+2)),ridge=1-abs(2*fbm(x/11+5,y/11,361,3)-1)
 let z=.5*(fbm(x/9,y/9,363,2)-.4)*2.4;if(r<R){const u=1-r/R;z+=15*u**1.35*(.55+.6*ridge)+1.2*(fbm(x/3.4,y/3.4,365,2)-.5)*u*2}
 const q=hypot(x-15,y+9);if(q<11)z=lerp(-.55,z,step(6.2,10.5,q));for(const w of frostWalks){const d=along(w,x,y).d;if(d<4)z=lerp(min(z,.25),z,step(1.4,4,d))}return z
}
const frostWalks=[[[38,-4],[30,-1],[26,4]],[[30,-1],[24,-19],[10,-21],[-2,-17]],[[26,4],[14,6],[5,0],[2,-9],[-2,-17],[-14,-16],[-24,-11]],[[14,6],[12,18],[5,27]],[[-2,-17],[-1.4,-24.5],[-9,-27]]]
// An icicle or a spire: six sides, each cut at a slant.
function spire(b,x,y,z,r,h,seed){const a=seed*1.7;b.with([1,0,.14*sin(a),x,0,1,.14*cos(a*1.3),y,0,0,1,z],g=>{g.lathe([[r*.92,-.4],[r,h*.18],[r*.72,h*.62],[0,h]],6,'Ice',['dff4ff','c4e8ff','e8e4ff'][seed%3],{facet:true,crease:5})})}
function fir(b,seed=1){
 // Rounds of boughs that droop, dark under their snow, and the snow on each of them a soft pad of its own.
 const go=random(seed*61),h=6.4+1.7*(seed%3),n=8;b.lathe([[.30,-.3],[.22,h*.3],[.05,h*.96]],10,'Bark','8a6c54',{crease:60})
 for(let k=0;k<n;k++){const t=k/n,z=.85+(h-1.25)*t,R=(1-t)**.9*h*.27+.34,m=max(4,round(8-4*t)),turn=go()*TAU
  F.clump(b,0,0,z-.02,[R*1.06,R*1.06,h*.055],round(34-20*t),seed*90+k,{mat:'Frond',size:.50+.42*R/2,up:.2,least:-.85,droop:.62,tint:'6f9a88',dark:.45})
  for(let i=0;i<m;i++){if(go()<.16)continue;const a=turn+TAU*(i+.25*(go()-.5))/m,c=cos(a),q=sin(a),L=R*(.40+.10*go()),W=R*(1.85/m)*(.85+.3*go()),H=.07+.07*R,d=R*.58;b.with([c*L,-q*W,0,d*c,q*L,c*W,0,d*q,-.42*L,0,H,z+.09+.02*R],g=>g.ball(0,0,0,1,'Snow',i%3?'ffffff':'eef6ff',9,5))}}
 b.ball(0,0,h-.28,.13,'Snow','ffffff',8,5,2.4);b.solid(0,0,0,.6,.6,3)
}
// The frozen pond: clear ice, cracked in white, with a fountain that froze as it fell.
function frozen(b){
 const n=48,r=i=>8.2*(1+.08*sin(3*TAU*i/n)+.05*sin(5*TAU*i/n+1)),p=(i,k,z)=>[k*r(i)*cos(TAU*i/n),k*r(i)*sin(TAU*i/n),z];for(let i=0;i<n;i++){b.face([p(i,.5,-.12),p(i,1,-.12),p(i+1,1,-.12),p(i+1,.5,-.12)],'Ice','cfeeff');b.face([[0,0,-.12],p(i,.5,-.12),p(i+1,.5,-.12)],'Ice','cfeeff')}b.solid(0,0,-1.12,13,13,1)
 const go=random(43);for(let i=0;i<13;i++){const a=go()*TAU;let x=1.4*cos(a),y=1.4*sin(a),t=a;for(let j=0;j<6;j++){t+=(go()-.5)*1.1;const l=.6+.8*go(),X=x+l*cos(t),Y=y+l*sin(t);if(hypot(X,Y)>7.2)break;const w=.035*(1-j/7);b.face([[x+w*sin(t),y-w*cos(t),-.112],[X+w*sin(t),Y-w*cos(t),-.112],[X-w*sin(t),Y+w*cos(t),-.112],[x-w*sin(t),y+w*cos(t),-.112]],'Snow','ffffff');x=X;y=Y}}
 for(let k=0;k<3;k++)b.lathe([[1.5-.42*k,.1+k*.95],[1.35-.4*k,.45+k*.95],[.34-.08*k,.75+k*.95],[.3-.08*k,1.05+k*.95]],14,'Ice','e4f6ff',{crease:30});for(let k=0;k<3;k++)ring(11-2*k,1.42-.42*k,(x,y,a,i)=>b.with([1,0,0,x,0,1,0,y,0,0,-1,.22+k*.95],g=>g.lathe([[.07,0],[.045,.25],[0,.45+.3*hash(i,k)]],6,'Ice','dff4ff',{facet:true})));spire(b,0,0,2.8,.2,1.3,1);b.solid(0,0,0,2.6,2.6,3.6);b.light(0,0,1.4,{range:9,power:1.3,color:'9fdcff'})
 ring(17,8.6,(x,y,a,i)=>{if(hash(i,51)<.42)return;i%3?Z.rock(b,x,y,.05,[.7,.6,.45],i+900,'ffffff','Glacier'):[0,1,2].forEach(k=>spire(b,x+.5*cos(k*2.1),y+.5*sin(k*2.1),0,.24-.04*k,1.1+1.3*hash(i,k),i+k))})
}
// A cave in old ice, blue within, with a bed of snow: the door is as wide as a great beast.
function icecave(b){
 for(const [x,y,z,r,i] of [[-3.1,.6,1.5,[1.6,2.8,2.9],1],[3.1,.5,1.4,[1.6,2.7,2.8],2],[0,.9,4.1,[3.9,2.9,1.2],3],[0,3.6,1.4,[3.2,1.3,2.8],4]]){Z.rock(b,x,y,z-.3,r,i+930,'ffffff','Glacier')}for(let i=0;i<26;i++){const a=i*2.4,x=3.4*cos(a)*(.8+.3*hash(i,1)),y=1+2.6*sin(a);spire(b,x,y,3.6+hash(i,3),.22+.2*hash(i,4),.9+1.7*hash(i,5),i)}
 for(let i=0;i<12;i++){const x=-2+i*.36;b.with([1,0,0,x,0,1,0,-1.5+.3*hash(i,8),0,0,-1,3.4],g=>g.lathe([[.12,0],[.07,.4],[0,.7+.9*hash(i,7)]],6,'Ice','dff4ff',{facet:true}))}for(const s of [-1,1])for(let k=0;k<3;k++)spire(b,s*(4.6+.5*k),-1.4-.5*k,0,.5-.1*k,3.4-.9*k,k+s+4)
 F.clump(b,0,.9,.02,[1.7,1.5,.12],20,951,{mat:'Frond',size:.6,up:1,least:0,tint:'eaf6ff'});b.light(0,1,1.8,{range:8,power:1.8,color:'7fd0ff'});for(const [x,y,w,d,h] of [[-3.2,.5,2.4,4.6,3.6],[3.2,.5,2.4,4.6,3.6],[0,3.7,5.4,1.8,3.6]])b.solid(x,y,0,w,d,h)
}
// An arch of ice that the wind cut, and spires round a nest: the roost of what loves the cold.
function icearch(b){const p=Array.from({length:17},(_,i)=>{const t=PI*i/16;return [4.4*cos(t),.5*sin(2*t),5.4*sin(t)**.8-.4]});F.tube(b,p,p.map((_,i)=>1.05-.42*sin(PI*i/16)),9,'dff4ff','Ice');for(let i=2;i<15;i++)b.with([1,0,0,p[i][0],0,1,0,p[i][1],0,0,-1,p[i][2]-.4],g=>g.lathe([[.1,0],[.06,.3],[0,.5+.9*hash(i,9)]],6,'Ice','e8f8ff',{facet:true}));for(const s of [-1,1]){b.solid(s*4.4,0,0,2.2,2.2,3);for(let k=0;k<4;k++)spire(b,s*(5.3+.5*k),.8*sin(k*2.2),0,.42-.07*k,2.6-.5*k,k+9)}}
function frostnest(b){ring(9,2.5,(x,y,a,i)=>spire(b,x,y,0,.42,2.2+2.2*hash(i,3),i+3));b.lathe([[1.9,0],[2.0,1.1],[1.7,1.3],[0,1.35]],7,'Glacier','ffffff',{facet:true});Z.nest(b,0,0,1.35,1.35,3,'cfeaff','Crystal');b.solid(0,0,0,5,5,3);b.light(0,0,2.6,{range:8,power:1.1,color:'a8e0ff'})}

// ---- What each isle has: `form` is added to its lawn, `walks` are trodden, `places` are kept clear ([x, y, radius]).
const wilds={
 beasts:{trees:40,low:210,flowers:420,places:{lodge:[7,-12,11.5],lagoon:[-19,-9,10.5],tortoise:[6,6,6.4],warren:[-18,17,8.4],roost:[30,-5,7],green:[25,17,9.4]},
  walks:[{w:2.6,p:[[8,-28.6],[7,-23],[7,-18.4]]},{w:2.2,p:[[7,-21],[-4,-20],[-12,-19.4],[-29.5,-15],[-33,-6],[-31,5],[-24,5.6],[-9.4,3.6],[-6.4,-5],[-4.6,-16],[-4,-20]]},{w:2.2,p:[[7,-21],[19,-20.4],[34,-17],[40.8,-6],[38,4.6],[20.4,4.6],[18.6,-7],[19,-20.4]]},{w:2.2,p:[[-9.4,3.6],[-7.4,10],[-8,22],[-13,27],[-34,28]]},{w:2.2,p:[[20.4,4.6],[14.8,9.2],[13.4,20],[10,28],[4,38.6]]},{w:2.2,p:[[38,4.6],[38,14],[42,24]]},{w:2,p:[[-7.4,10],[2,14.4],[13.4,14.6]]},{w:2,p:[[-13,27],[0,28.6],[10,28]]}]},
 meadow:{trees:14,kinds:['leaf','leaf','olive','white'],low:120,flowers:1150,places:{oak:[-20,12,5],spring:[-31,-10,6.6],byre:[12,-12,10],hill:[25,15,9],ruin:[0,28,6]},mounds:[[-20,12,18,4.6],[-4,-25,11,2.0],[2,27,12,1.9],[33,-12,9,1.6]],up:['oak','ruin'],
  walks:[{w:2.4,p:[[-5,-34],[-4,-24],[-2,-18.4],[12,-18.2],[24,-18],[32,-13],[38,-8]]},{w:2.8,p:[[-2,-18.4],[-20,-20],[-37,-18],[-41.4,-4],[-38,14],[-28,27],[-12,33],[8,36],[26,29],[37,18],[38,4],[30,1],[14,0],[-4,-2],[-12,-10],[-20,-20]]},{w:1.8,p:[[-4,-2],[-12,4],[-17,8]]},{w:1.8,p:[[14,0],[15,8]]}]},
 forest:{trees:118,big:1.45,kinds:['leaf','leaf','leaf','olive','leaf','cypress','rowan'],low:420,flowers:170,places:{hollow:[17,6,7.4],glade:[-12,-2,7.4],den:[-22,20,5.6],log:[4,-20,5.4]},mounds:[[-27,29,9,2.2],[24,22,12,2.4],[20,-24,10,1.6]],
  walks:[{w:2.2,p:[[-4,-33],[-5,-24],[-3,-12],[2,-4],[13,-3.4],[17,-2.4]]},{w:2,p:[[-5,-24],[-18,-18],[-28,-8],[-28,6],[-20,13],[-6,16],[6,16],[10,12],[8,2],[2,-4]]},{w:2,p:[[17,-2.4],[28,-6],[37,-13]]},{w:1.8,p:[[6,16],[14,25],[27,14],[30,2],[28,-6]]}]},
 swamp:{trees:34,kinds:['willow','willow','willow','olive','lilac'],low:170,flowers:140,places:{hut:[14,10,5],grove:[-21,-15,8.6]},form:bogHeight,walks:[{w:2,p:[[14,10],[4.6,8]]},{w:1.8,p:[[-20,-4],[-21,-8]]},{w:2,p:[[37,-9],[30.6,-8]]},{w:2,p:[[-4,36],[-4,32]]},{w:2,p:[[-36,0],[-26.6,4]]}]},
 frost:{trees:44,kinds:['fir'],low:0,flowers:0,ash:true,places:{frozen:[15,-9,9.6],icecave:[-9,-22,7],icearch:[14,24,7],frostnest:[-27,-13,4.6]},form:frostHeight,walks:frostWalks.map(p=>({w:2,p,cut:true}))},
 volcano:{trees:15,kinds:['rowan'],low:46,flowers:0,ash:true,places:{perch:[-13,-20.4,5.6],caves:[20,-21,10.4]},form:coneHeight,
  walks:[{w:2.6,p:[[-34,-22],[-29,-12],[-29,0],[-25.4,3]]},{w:2.2,p:[[-29,0],[-32,12],[-29,24],[-20,34]]},{w:2.2,p:[[-29,-12],[-18,-25.6],[over[0]-4.4,over[1]]]},{w:2.2,p:[[over[0]+4.4,over[1]],[8,-25],[18,-27],[27,-25]]},{w:2.2,p:road.map(q=>q.slice(0,2)),cut:true}]}
}
for(const [k,w] of Object.entries(wilds))if(w.form)L.isles[k].form=w.form
// Where birds come down: tall posts with arms, boxes and a bath; and the round lawn where great wings land.
function roost(b){
 for(const [x,y,h,n,i] of [[0,1.6,7.4,4,1],[-3.8,-1.4,5.2,3,2],[3.7,-1.8,6.0,3,3],[-2.4,4.6,4.6,3,4],[3.6,4.0,5.0,3,5]])b.at(x,y,0,i*31,g=>{g.lathe([[.34,0],[.34,.2],[.2,.35],[.15,1.2],[.12,h],[0,h+.1]],12,'Iron','2c6f62',{crease:35});for(let k=0;k<n;k++){const z=h*(.48+.5*k/n),l=1.9-.35*k,a=k*70/D;for(const s of [-1,1]){const p=[[0,0,z],[s*l*.5*cos(a),s*l*.5*sin(a),z+.34],[s*l*cos(a),s*l*sin(a),z+.26]];F.tube(g,p,[.07,.055,.04],7,'2c6f62','Iron');g.bar([s*l*cos(a)+.35*sin(a),s*l*sin(a)-.35*cos(a),z+.28],[s*l*cos(a)-.35*sin(a),s*l*sin(a)+.35*cos(a),z+.28],.07,.07,'Wood','c99a6c');if((k+(s>0?1:0))%2)g.at(s*l*.62*cos(a),s*l*.62*sin(a),z-.75,a*D,e=>{e.lathe([[0,0],[.28,.04],[.34,.3],[.3,.6],[0,1.0]],12,'Paint',['d9653e','3f9a92','e9b44c','8a5ac2'][(k+i)%4],{crease:45});e.with([1,0,0,0, 0,0,1,-.345, 0,-1,0,.36],q=>P.disc(q,0,0,0,0,.1,'Iron','1c1a1c',12));e.bar([0,0,.98],[0,0,1.2],.03,.03,'Iron','2c6f62')})}}P.finial(g,0,0,h,.7);g.solid(0,0,0,.6,.6,h)})
 b.at(.2,-4.2,0,0,g=>{g.lathe([[.7,0],[.7,.14],[.26,.3],[.2,.95],[.9,1.15],[1.05,1.3],[.95,1.32],[.6,1.2],[0,1.18]],28,'Trim',T.trim,{crease:35});P.disc(g,0,0,1.26,0,.84,'Water','ffffff',24);g.solid(0,0,0,1.5,1.5,1.3)});for(let i=0;i<14;i++){const a=i*2.4;F.blooms(b,(5.6+.5*hash(i,2))*cos(a),(5.6+.5*hash(i,2))*sin(a),0,.5,i+730,['fff0d8','9fb2ff','ffd9a0'][i%3])}
}
function green(b){
 for(const [r0,r1,m,t] of [[7.6,8.4,'Paving','ffffff'],[7.48,7.62,'Gilt','ffffff'],[2.0,2.14,'Gilt','ffffff']])P.disc(b,0,0,.035,r0,r1,m,t,64);P.star(b,0,0,.045,1.9,{hi:'3f9a92',lo:'236a68'});P.disc(b,0,0,.03,0,2.0,'Paving','ffffff',40);ring(8,8.9,(x,y,a,i)=>b.at(x,y,0,a*D,g=>{g.box(0,0,0,.5,.5,1.0,'Ashlar','f3e2bd',{skip:'b',chamfer:.05});P.lamp(g,0,0,1.0,.19,{light:i%4===0,range:9});g.solid(0,0,0,.6,.6,1.4)}),.5)
 for(let k=0;k<4;k++)V.seat(b,0,0,9.3,k*90+32,k*90+58)
}
module.exports={wilds,make:{oak,spring,byre,ruin,hollow,glade,den,log,hut,perch,caves,roost,green,frozen,icecave,icearch,frostnest},planks,bog,bogLife,bogHeight,BOG,fire,slab,over,lookout,road,stream,cone,LAKE,columns,at,along,boards,coneHeight,frostHeight,fir,peak}
