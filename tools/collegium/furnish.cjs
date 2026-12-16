// What stands in the hall and the workshop. Every piece is a thing of its own: a scene places it.
const P=require('./parts.cjs'),F=require('./flora.cjs'),{random,add,mul,unit,lerp,PI,TAU}=require('./core.cjs')
const {sin,cos,abs,min}=Math
const W='ffdcb4',D='c08a5c'
// A long table with its runner, flowers, candles and plates. Runs along y, 7.2 m.
function table(b){
 const L=7.2,w=1.15,h=.80
 b.box(0,0,h-.09,w,L,.09,'Wood',W,{chamfer:.02});b.box(0,0,h-.22,w*.8,L-.5,.13,'Wood',D)
 for(const y of [-L/2+.55,0,L/2-.55]){for(const x of [-.38,.38]){b.box(x,y,0,.16,.16,h-.2,'Wood',D);b.box(x,y,.0,.24,.24,.10,'Wood',D)}b.box(0,y,.18,.8,.10,.12,'Wood',D)}
 b.box(0,0,.18,.12,L-1.1,.10,'Wood',D)
 b.box(0,0,h+.002,.46,L+.02,.008,'Cloth','1b6f66',{skip:'b'});for(const s of [-1,1])b.box(s*.21,0,h+.004,.03,L+.02,.009,'Cloth','d8a850',{skip:'b'})
 for(const s of [-1,1]){const y=s*(L/2+.015);const q=[[-.36,y,h-.62],[.36,y,h-.62],[.36,y,h+.01],[-.36,y,h+.01]];b.face(s<0?q:q.slice().reverse(),'Runner','ffffff',{uv:s<0?[[0,0],[1,0],[1,1],[0,1]]:[[0,1],[1,1],[1,0],[0,0]]})}
 for(let i=0;i<9;i++)for(const s of [-1,1]){
  const y=-L/2+.45+i*.79;b.at(s*.40,y,h,0,g=>{g.lathe([[.06,0],[.13,.012],[.135,.02],[.10,.014],[0,.012]],14,'Paint',i%3?'f4ead6':'cfe3dd',{crease:60});if((i+s)%2)g.lathe([[.02,.02],[.07,.03],[.05,.06],[0,.07]],8,'Paint',['d69a55','b9623c','8fae4a'][i%3])})
  b.at(s*.27,y+.2,h,0,g=>g.lathe([[.035,0],[.04,.02],[.014,.04],[.014,.08],[.045,.11],[.04,.17]],8,'Brass','ffffff',{crease:50}))
 }
 for(const y of [-1.75,1.75]){b.at(0,y,h,0,g=>{g.lathe([[.08,0],[.14,.06],[.15,.16],[.09,.24],[.12,.28]],12,'Paint','e9dfc8',{crease:60});F.blooms(g,0,0,.22,.27,round(y*7)+40,'a887f2')})}
 for(const y of [-3.0,-.7,.0,.7,3.0])b.at(0,y,h,0,g=>{g.lathe([[.09,0],[.08,.02],[.02,.04],[.018,.12],[.05,.14],[.045,.155]],10,'Brass','ffffff',{crease:45});g.lathe([[.025,.155],[.025,.34],[0,.345]],8,'Paint','fff3da');g.lathe([[0,.345],[.016,.37],[.010,.40],[0,.43]],6,'Lamp','ffffff')})
 b.solid(0,0,0,w,L,h)
}
const round=Math.round
function bench(b){
 const L=3.4;b.box(0,0,.40,.36,L,.07,'Wood',W,{chamfer:.015});for(const y of [-L/2+.35,L/2-.35]){b.box(0,y,0,.30,.10,.40,'Wood',D);b.box(0,y,0,.36,.14,.06,'Wood',D)}b.box(0,0,.2,.06,L-.8,.09,'Wood',D);b.solid(0,0,0,.36,L,.45)
}
// A chair that looks north, with the teal cushion of the assembly.
function chair(b){
 for(const x of [-.21,.21]){b.box(x,.2,0,.055,.055,.46,'Wood',D);b.bar([x,-.2,0],[x,-.2,.48],.055,.055,'Wood',D);b.bar([x,-.2,.46],[x,-.29,1.06],.05,.055,'Wood',D);b.box(x,0,.2,.03,.36,.04,'Wood',D)}
 b.box(0,0,.43,.50,.48,.05,'Wood',W);b.box(0,.01,.48,.45,.43,.06,'Cloth','1f8c88',{chamfer:.02})
 b.bar([-.23,-.287,1.04],[.23,-.287,1.04],.10,.05,'Wood',W);b.bar([-.21,-.235,.68],[.21,-.235,.68],.07,.035,'Wood',W);for(const x of [-.12,0,.12])b.bar([x,-.237,.68],[x,-.283,1.0],.05,.025,'Wood',W)
}
// Tables on their sides and benches, strapped on a trolley: the hall when it is cleared.
function trolley(b){
 b.box(0,0,.20,1.2,2.7,.10,'Wood',D);for(const x of [-.5,.5])for(const y of [-1.1,1.1]){b.hoop([x,y,.11],.085,.03,[0,1,0],[0,0,1],'Iron','3a4148',14,5);b.box(x,y,.1,.05,.05,.12,'Iron','4a4d55')}
 for(const y of [-1.3,1.3])b.box(0,y,.3,1.2,.07,1.7,'Wood',D);for(let i=0;i<5;i++)b.box(-.42+i*.21,0,.31,.10,2.4,1.3+.1*(i%2),'Wood',i%2?W:'f0cda6');b.bar([-.62,-.6,1.2],[.62,-.6,1.2],.05,.05,'Cloth','1b6f66');b.bar([-.62,.6,1.2],[.62,.6,1.2],.05,.05,'Cloth','1b6f66');b.solid(0,0,0,1.2,2.7,1.9)
}
function chairstack(b){for(let i=0;i<4;i++)b.at(0,-i*.07,i*.16,0,chair);b.solid(0,-.1,0,.55,.7,1.5)}
function potplant(b,seed=1){P.pot(b,0,0,0,.95,seed%2?'b98a3a':'cf7d48');F.frond(b,0,0,.7,1.9,seed);b.solid(0,0,0,.8,.8,1)}
// The golem of the workshop, on one knee: ivory plates, gilt bands, jade lights. Faces -Y.
function golem(b){
 const I='f4ead2',E='Trim',G='Gold',J='Iron',j='4b5058'
 const limb=(p,q,r0,r1,plates=1)=>{
  // A tapered sleeve of ivory between two gilt cuffs, round a dark rod.
  const t=unit(add(q,mul(p,-1))),l=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]),s=abs(t[2])>.95?[1,0,0]:unit([t[1],-t[0],0]),u=[t[1]*s[2]-t[2]*s[1],t[2]*s[0]-t[0]*s[2],t[0]*s[1]-t[1]*s[0]]
  b.with([s[0],u[0],t[0],p[0],s[1],u[1],t[1],p[1],s[2],u[2],t[2],p[2]],g=>{
   g.lathe([[r0*.5,0],[r1*.5,l]],10,J,j);g.lathe([[r0*.72,l*.08],[r0*1.02,l*.14],[r0*1.08,l*.34],[lerp(r0,r1,.6),l*.62],[r1*.98,l*.82],[r1*.76,l*.90]],16,E,I,{crease:50})
   g.lathe([[r0*.80,l*.06],[r0*1.12,l*.10],[r0*1.12,l*.16],[r0*1.0,l*.18]],16,G,'ffffff',{crease:40});g.lathe([[r1*1.0,l*.78],[r1*1.1,l*.82],[r1*1.1,l*.88],[r1*.8,l*.92]],16,G,'ffffff',{crease:40})
   g.ball(0,-lerp(r0,r1,.4)*1.02,l*.46,.11,'Aether','ffffff',8,6)
  })
 }
 const joint=(p,r)=>{b.ball(...p,r,J,j,14,9);b.hoop(p,r*1.02,.05,[1,0,0],[0,0,1],G,'ffffff',20,6)}
 // Legs: the left knee down, the right one up.
 const hipL=[-.62,.2,1.45],hipR=[.62,.2,1.45];joint(hipL,.36);joint(hipR,.36)
 limb(hipL,[-.95,-.95,.50],.40,.34);joint([-.95,-1.0,.46],.33);limb([-.95,-.85,.42],[-.95,.85,.34],.34,.28);b.box(-.95,1.15,.05,.5,.7,.45,E,I,{chamfer:.1})
 limb(hipR,[.95,-1.15,1.62],.40,.34);joint([.95,-1.2,1.62],.33);limb([.95,-1.2,1.55],[.95,-1.1,.35],.34,.30);b.box(.95,-1.3,.03,.62,1.15,.38,E,I,{chamfer:.12});b.box(.95,-1.3,.0,.7,1.2,.10,G,'ffffff')
 // Pelvis, waist, the great chest that leans forward.
 b.at(0,.15,1.15,0,g=>{g.lathe([[.5,0],[.82,.18],[.86,.5],[.6,.66]],16,E,I,{crease:50});g.lathe([[.88,.36],[.96,.40],[.96,.52],[.88,.56]],20,G,'ffffff');g.lathe([[.5,.6],[.44,.9],[.52,1.2]],14,J,j)},[1.05,.8,1])
 const tilt=-18*PI/180,c=cos(tilt),s=sin(tilt)
 b.with([1,0,0,0, 0,c,s,-.02, 0,-s,c,2.05],g=>{
  g.at(0,0,0,0,k=>k.lathe([[.52,0],[.86,.22],[1.22,.75],[1.30,1.2],[1.06,1.55],[.48,1.78]],20,E,I,{crease:42}),[1.12,.78,1])
  g.at(0,0,0,0,k=>{k.lathe([[.90,.18],[.98,.22],[1.0,.34],[.94,.36]],24,G,'ffffff',{crease:40});k.lathe([[1.10,1.50],[1.16,1.54],[1.0,1.66],[.92,1.66]],24,G,'ffffff',{crease:40})},[1.12,.78,1])
  for(const e of [-1,1]){g.bar([e*.10,-1.02,.5],[e*.55,-.98,1.42],.07,.07,G,'ffffff');g.ball(e*.72,-.86,1.05,.13,'Aether','ffffff',10,7);g.hoop([e*.72,-.88,1.05],.17,.035,[1,0,0],[0,.3,1],G,'ffffff',18,5)}
  g.ball(0,-.98,1.02,.23,'Aether','ffffff',14,9);g.hoop([0,-1.0,1.02],.31,.06,[1,0,0],[0,.18,1],G,'ffffff',28,7)
  // Shoulders like domes.
  for(const e of [-1,1]){g.at(e*1.55,0,1.22,0,k=>{k.ball(0,0,0,.62,E,I,18,11,.86);k.lathe([[.63,-.10],[.69,-.06],[.69,.04],[.62,.08]],22,G,'ffffff',{crease:40});k.ball(0,-.52,.24,.13,'Aether','ffffff',10,7)})}
  // The head, bowed a little.
  g.at(0,-.22,1.72,0,k=>{
   k.lathe([[.22,0],[.22,.22]],12,J,j);k.at(0,-.05,.2,0,m=>m.lathe([[.22,0],[.37,.14],[.42,.42],[.38,.66],[.22,.84],[0,.90]],18,E,I,{crease:60}),[.95,1.08,1])
   k.hoop([0,-.06,.66],.415,.04,[1,0,0],[0,1,.25],G,'ffffff',28,6);k.bar([0,-.50,.60],[0,.0,1.10],.09,.05,G,'ffffff')
   for(const e of [-1,1]){k.ball(e*.16,-.44,.56,.062,'Aether','ffffff',10,7,.7);k.ball(e*.40,-.05,.5,.14,G,'ffffff',12,8)}
   k.box(0,-.44,.28,.26,.10,.10,J,j)
  })
 })
 // Arms hang to the floor on their knuckles.
 const arm=(e,el,ha)=>{const sh=[e*1.60,-.42,3.10];limb(sh,el,.36,.30);joint(el,.30);limb(el,ha,.36,.30);const p=ha
  b.at(p[0],p[1],p[2]-.32,e*8,g=>{g.box(0,0,0,.56,.46,.36,E,I,{chamfer:.10});g.box(0,0,.30,.5,.42,.08,G,'ffffff');for(let i=0;i<4;i++){g.box(-.21+i*.14,-.30,-.02,.115,.26,.16,E,I,{chamfer:.03});g.ball(-.21+i*.14,-.18,.12,.07,G,'ffffff',8,6);g.box(-.21+i*.14,-.43,-.12,.105,.16,.2,E,I,{chamfer:.03})}})}
 arm(-1,[-2.05,-1.05,1.95],[-1.75,-1.75,.50]);arm(1,[2.10,-.95,1.95],[1.95,-1.85,.50])
 b.solid(0,-.2,0,3.4,2.8,3.6)
}
function platform(b){
 b.lathe([[4.4,0],[4.4,.10],[4.25,.16],[4.15,.16]],64,'Trim','f3deb6',{crease:30});P.disc(b,0,0,.16,0,4.2,'Marble','f0dcc0',64);P.disc(b,0,0,.166,3.7,4.02,'Inlay','2f8f88',64);P.disc(b,0,0,.170,3.50,3.58,'Gilt','ffffff',64);P.disc(b,0,0,.170,4.08,4.16,'Gilt','ffffff',64);P.star(b,0,0,.172,3.3,{hi:'e4b65e',lo:'b98032'});b.solid(0,0,0,6.2,6.2,.16)
}
function scaffold(b,h=2.9){
 for(const x of [-.75,.75])for(const y of [-.65,.65])b.box(x,y,0,.13,.13,h+(y>0?1:0),'Wood',D);for(const z of [.9,h-.2])for(const s of [-1,1]){b.box(0,s*.65,z,1.6,.07,.12,'Wood',W);b.box(s*.75,0,z,.07,1.4,.12,'Wood',W)}
 b.bar([-.75,.65,.2],[.75,.65,h-.3],.07,.07,'Wood',D);b.box(0,0,h-.05,1.8,1.6,.07,'Wood',W);b.box(0,.65,h+.85,1.6,.07,.1,'Wood',W)
 for(const x of [-.28,.28])b.bar([x,-1.75,0],[x,-.72,h+.5],.07,.08,'Wood',D);for(let i=1;i<9;i++){const t=i/9;b.bar([-.28,lerp(-1.75,-.72,t),(h+.5)*t],[.28,lerp(-1.75,-.72,t),(h+.5)*t],.045,.045,'Wood',W)}b.solid(0,0,0,1.7,1.5,h)
}
// A bench of the trade, with its work on it. 2.6 m wide, its worker stands at -Y.
function workbench(b,seed=1){
 const go=random(seed*977);b.box(0,0,.84,2.6,.95,.10,'Wood',W,{chamfer:.02});for(const x of [-1.15,1.15])for(const y of [-.36,.36])b.box(x,y,0,.14,.14,.84,'Wood',D);b.box(0,0,.22,2.4,.8,.06,'Wood',D);b.box(.7,-.02,.50,.9,.85,.34,'Wood','e0b48a');for(const z of [.56,.70])b.ball(.7,-.46,z,.025,'Gold','ffffff',6,4)
 b.box(0,.02,.942,.4,.97,.006,'Cloth','235f68');b.at(-.65,-.05,.945,8,g=>g.face([[-.42,-.28,0],[.42,-.28,0],[.42,.28,0],[-.42,.28,0]],'Scroll','ffffff',{uv:[[0,0],[0,1],[1,1],[1,0]].map(([u,v])=>[v,u])}))
 for(let i=0;i<3;i++)b.box(1.0,.18,.94+i*.06,.36,.26,.055,'Paint',['8b2f2a','28507c','2f6b4a'][(i+seed)%3])
 for(let i=0;i<4;i++){const x=.25+i*.16;b.at(x,.22-.05*(i%2),.94,0,g=>g.lathe([[.06,0],[.06,.04],[.035,.05],[.035,.2+.1*go()],[.06,.32],[.06,.36],[0,.37]],10,i%2?'Brass':'Iron',i%2?'ffffff':'5a616b',{crease:40}))}
 if(seed%2)P.lamp(b,-1.08,.25,.94,.13,{light:false});else{P.crystal(b,-1.05,.2,1.15,.12);b.hoop([-1.05,.2,1.15],.2,.02,[1,0,0],[0,.4,1],'Gold','ffffff',24,5)}
 for(let i=0;i<2;i++)b.box(-.6+.7*i,0,.28,.55,.5,.28,'Wood',i?W:'d8ac80');b.solid(0,0,0,2.6,.95,.95)
}
function shelves(b,seed=1){
 const go=random(seed*499),w=2.6,h=2.7;for(const x of [-w/2,0,w/2])b.box(x,0,0,.08,.5,h,'Wood',D);b.box(0,.23,0,w,.04,h,'Wood','a87850');b.box(0,0,h,w+.2,.62,.10,'Wood',W)
 for(let k=0;k<5;k++){const z=.12+k*.54;b.box(0,0,z,w,.48,.05,'Wood',W);for(let x=-w/2+.2;x<w/2-.12;x+=.19+.07*go()){if(abs(x)<.1)continue;const t=go();if(t<.5)b.box(x,0,z+.05,.07+.06*go(),.28,.24+.12*go(),'Paint',['8b2f2a','28507c','2f6b4a','a8783a','5a2a86'][Math.floor(go()*5)]);else if(t<.78)b.at(x,-.02,z+.05,0,g=>g.lathe([[.07,0],[.085,.08],[.07,.2],[.03,.25],[.04,.3]],9,t<.64?'Paint':'Brass',['3c9a93','d8c9a6','b9623c'][Math.floor(go()*3)],{crease:45}));else if(t<.88)P.crystal(b,x,0,z+.17,.07);else b.box(x,0,z+.05,.16,.3,.2,'Wood','d8ac80')}}
 b.solid(0,0,0,w,.5,h)
}
function crystals(b){P.pot(b,0,0,0,.6,'a87a35');for(const [x,y,r,t] of [[0,0,.17,0],[.17,.05,.11,.3],[-.16,.06,.12,-.3],[.04,-.15,.09,.1],[-.07,.17,.1,-.1]])b.with([1,0,t,x,0,1,t*.4,y,0,0,1,.72],g=>g.lathe([[r*.8,-.1],[r,r*2.2],[0,r*4.2]],6,'Aether','ffffff',{facet:true}))}
function easel(b){for(const x of [-.45,.45])b.bar([x,-.25,0],[x*.75,.12,1.85],.06,.06,'Wood',D);b.bar([0,.65,0],[0,.1,1.7],.06,.06,'Wood',D);b.box(0,-.10,.78,1.2,.14,.05,'Wood',W);const q=[[-.55,-.10,.83],[.55,-.10,.83],[.55,.12,1.85],[-.55,.12,1.85]];b.sheet(q,'Wood',W);b.face(q.map(p=>[p[0]*.88,p[1]-.02,p[2]*.97+.04]),'Scroll','ffffff',{uv:[[0,.1],[1,.1],[1,.75],[0,.75]]});b.solid(0,.1,0,1.1,.7,1.6)}
function crate(b,s=1){b.box(0,0,0,.9*s,.9*s,.8*s,'Wood','f0cda6');for(const x of [-1,1]){b.box(x*.41*s,0,0,.10*s,.94*s,.84*s,'Wood',D)}b.solid(0,0,0,.9*s,.9*s,.8*s)}
function barrel(b){b.lathe([[.28,0],[.36,.25],[.38,.45],[.36,.65],[.28,.9],[.25,.9],[.25,.84],[0,.84]],14,'Wood',W,{crease:40});for(const z of [.16,.72])b.lathe([[.345,z-.03],[.365,z],[.345,z+.04]],14,'Iron','5a616b');b.solid(0,0,0,.7,.7,.9)}
// The dock's crane: a gilt and timber jib that swings over the water (towards +X).
function crane(b){
 b.lathe([[1.3,0],[1.3,.3],[1.0,.45]],18,'Trim','ecd6ac',{crease:30,cap:true});b.box(0,0,.4,.5,.5,4.6,'Wood',D);for(const z of [.6,2.4,4.6])b.box(0,0,z,.62,.62,.18,'Brass','ffffff')
 b.bar([0,0,4.6],[6.4,0,7.4],.34,.34,'Wood',W);b.bar([0,0,1.6],[3.2,0,5.8],.24,.24,'Wood',D);b.bar([-1.7,0,4.6],[0,0,5.1],.26,.26,'Wood',W);b.box(-1.8,0,3.7,.9,.9,1.0,'Iron','4b5058');b.bar([0,0,5.0],[0,0,6.9],.26,.26,'Wood',D);for(const s of [-.12,.12]){b.bar([0,s,6.9],[6.3,s,7.5],.03,.03,'Iron','4b5058');b.bar([0,s,6.9],[-1.7,s,4.9],.03,.03,'Iron','4b5058')}
 b.hoop([6.35,0,7.4],.34,.07,[1,0,0],[0,0,1],'Brass','ffffff',22,6);b.hoop([.0,-.36,2.2],.5,.05,[1,0,0],[0,0,1],'Brass','ffffff',22,6);b.bar([6.65,0,7.4],[6.65,0,3.2],.04,.04,'Iron','4b5058');b.ball(6.65,0,3.1,.2,'Brass','ffffff',10,7);b.hoop([6.65,0,2.72],.2,.05,[1,0,0],[0,0,1],'Iron','4b5058',16,6,-2.4,1.6);b.solid(0,0,0,1.6,1.6,5)
}
// A desk of the Archive's terrace.
function desk(b,seed=1){b.box(0,0,.70,1.9,.85,.07,'Wood',W,{chamfer:.015});for(const x of [-.8,.8])b.box(x,0,0,.09,.7,.70,'Wood',D);b.box(0,.1,.25,1.6,.06,.1,'Wood',D);b.face([[-.6,-.25,.775],[-.1,-.22,.775],[-.14,.14,.775],[-.64,.11,.775]],'Scroll','ffffff',{uv:[[0,0],[1,0],[1,1],[0,1]]});for(let i=0;i<3;i++)b.box(.35,.08,.77+i*.05,.32,.24,.05,'Paint',['28507c','8b2f2a','5a2a86'][(i+seed)%3]);P.lamp(b,.72,.15,.77,.09,{light:false});for(const s of [-1,1])b.at(0,s*.85,0,s>0?180:0,g=>{g.box(0,0,.40,1.5,.32,.06,'Wood',W);for(const x of [-.6,.6])g.box(x,0,0,.07,.28,.4,'Wood',D)});b.solid(0,0,0,1.9,1.7,.75)}
// Books on their boards: 1.8 m wide, 2.5 m high, its face to -Y and its back on the wall.
function bookcase(b,seed=1){
 const go=random(seed*331+3),w=1.8,h=2.5,C=['8b2f2a','28507c','2f6b4a','a8783a','5a2a86','7a4630','35605e'];for(const x of [-w/2,w/2])b.box(x,0,0,.07,.4,h,'Wood',D);b.box(0,.18,0,w,.04,h,'Wood','a87850',{skip:'b'});b.box(0,0,h,w+.16,.5,.09,'Wood',W);b.box(0,0,0,w,.4,.1,'Wood',D)
 for(let k=0;k<5;k++){const z=.1+k*.48;b.box(0,0,z,w-.06,.38,.04,'Wood',W);for(let x=-w/2+.08;x<w/2-.2;){const t=go(),l=.16+.22*go();if(t<.82)b.box(x+l/2,.02,z+.04,l,.24,.24+.14*go(),'Paint',C[Math.floor(go()*7)],{skip:'b',chamfer:.012});else if(t<.9)b.at(x+l/2,0,z+.04,0,g=>g.lathe([[.06,0],[.075,.1],[.03,.2],[.04,.24]],9,'Brass','ffffff',{crease:45}));x+=l+.012}}
 b.solid(0,0,0,w,.45,h)
}
// A stack of the library, books on both sides: 2.6 m long, 3.7 m high. It stands out from the wall along X.
function stack(b,seed=1){
 const go=random(seed*733+9),w=2.6,h=3.7,C=['8a3b34','3f5f80','4a6e54','b08a52','5f4478','7d5138','4d716c','caa05a','a4604a','d8c39a','6b4636'];for(const x of [-w/2,-.02,w/2])b.box(x,0,0,.08,.66,h,'Wood',D);b.box(0,0,0,w+.06,.72,.16,'Wood',D,{chamfer:.02});b.box(0,0,h,w+.2,.84,.12,'Wood',W,{chamfer:.03});b.box(0,0,h+.12,w+.06,.7,.07,'Wood',D);b.box(0,0,.1,w,.03,h-.1,'Wood','a87850',{skip:'b'})
 for(const s of [-1,1])for(let k=0;k<8;k++){const z=.17+k*.44;b.box(0,s*.17,z,w-.06,.3,.035,'Wood',W);for(const [a,c] of [[-w/2+.07,-.08],[.05,w/2-.07]])for(let x=a;x<c-.04;){const t=go(),l=min(c-x,.035+.075*go());if(t<.9)b.box(x+l/2,s*(.17+.03*go()),z+.035,l-.008,.21,.23+.13*go(),'Paint',C[Math.floor(go()*C.length)],{skip:'b',chamfer:0});x+=l+(t>.97?.12:0)}}
 // A brass plate on the end, and a lamp over it.
 b.box(w/2+.045,0,1.5,.02,.3,.18,'Brass','ffffff',{chamfer:0});b.box(w/2+.05,0,2.35,.06,.3,.5,'Wood',W,{chamfer:.02});P.lamp(b,w/2+.2,0,2.5,.08,{light:false});b.bar([w/2,0,2.48],[w/2+.2,0,2.48],.03,.03,'Brass','ffffff')
 if(seed%3===2){for(const x of [-.75,-.3])b.bar([x,-.95,0],[x,-.40,3.0],.05,.05,'Wood',W);for(let i=1;i<10;i++){const t=i/10;b.bar([-.75,-.95+.55*t,3*t],[-.3,-.95+.55*t,3*t],.04,.04,'Wood',W)}}
 b.solid(0,0,0,w,.72,h)
}
// A wall of the gallery's books, 2.3 m wide and 2.9 m high, its back to +Y.
function wallcase(b,seed=1){
 const go=random(seed*419+5),w=2.3,h=2.9,C=['8a3b34','3f5f80','4a6e54','b08a52','5f4478','7d5138','4d716c','caa05a','a4604a','d8c39a','6b4636'];for(const x of [-w/2,0,w/2])b.box(x,0,0,.08,.42,h,'Wood',D);b.box(0,.18,0,w,.04,h,'Wood','a87850',{skip:'b'});b.box(0,0,h,w+.2,.54,.12,'Wood',W,{chamfer:.03});b.box(0,0,0,w,.46,.14,'Wood',D)
 for(let k=0;k<6;k++){const z=.15+k*.455;b.box(0,0,z,w-.06,.38,.035,'Wood',W);for(const [a,c] of [[-w/2+.06,-.06],[.06,w/2-.06]])for(let x=a;x<c-.04;){const t=go(),l=min(c-x,.04+.085*go());if(t<.9)b.box(x+l/2,-.02-.04*go(),z+.035,l-.008,.23,.24+.13*go(),'Paint',C[Math.floor(go()*C.length)],{skip:'b',chamfer:0});x+=l+(t>.97?.12:0)}}
 b.solid(0,0,0,w,.48,h)
}
// An open book that hangs in the air, tilted by `t`.
function openbook(b,seed=1,t=0){
 const C=['8b2f2a','28507c','2f6b4a','5a2a86','a8783a'][seed%5],w=.30,d=.44;for(const s of [-1,1]){const p=(u,v,z)=>[s*u,v,z+u*.42+v*t],q=[p(0,-d/2,.03),p(w,-d/2,.03),p(w,d/2,.03),p(0,d/2,.03)],c=[p(0,-d/2-.02,0),p(w+.02,-d/2-.02,0),p(w+.02,d/2+.02,0),p(0,d/2+.02,0)],O={uv:[[0,0],[1,0],[1,1],[0,1]]}
  b.face(s>0?q:q.slice().reverse(),'Scroll','ffffff',{uv:s>0?O.uv:O.uv.slice().reverse()});b.face(s>0?c.slice().reverse():c,'Paint',C);b.face(s>0?c.map(r=>[r[0],r[1],r[2]+.012]):c.map(r=>[r[0],r[1],r[2]+.012]).reverse(),'Paint',C)}
}
// The keeper's counter: a broad desk with a ledger, a bell and two lamps. One stands behind it at +Y.
function counter(b){
 b.box(0,0,0,4.0,.8,.98,'Wood',D,{chamfer:.02});b.box(0,0,.98,4.2,.96,.08,'Wood',W,{chamfer:.02});for(let i=0;i<5;i++)b.box(-1.6+i*.8,-.41,.18,.62,.05,.66,'Wood',W,{chamfer:.02});b.box(0,-.40,0,4.06,.1,.12,'Wood',D)
 for(const x of [-1.6,1.6])P.lamp(b,x,0,1.06,.13,{light:false});b.box(-.5,-.05,1.06,.5,.36,.05,'Paint','5a2a86');b.face([[-.2,-.2,1.07],[.35,-.2,1.07],[.35,.2,1.07],[-.2,.2,1.07]],'Scroll','ffffff',{uv:[[0,0],[1,0],[1,1],[0,1]]});b.lathe([[.08,1.06],[.07,1.1],[.03,1.14],[0,1.15]],12,'Gold','ffffff',{crease:40});for(let i=0;i<4;i++)b.box(.95,.05,1.06+i*.055,.36,.27,.052,'Paint',['28507c','8b2f2a','2f6b4a','a8783a'][i]);b.solid(0,0,0,4.1,.9,1.1)
}
// A bed with four posts and curtains of the house: its head at +Y on the wall.
function bed(b,tint){
 const L=2.1,w=1.2,h=2.25;for(const x of [-w/2,w/2])for(const y of [-.1,-L]){b.box(x,y,0,.09,.09,h,'Wood',D);b.ball(x,y,h+.05,.07,'Gold','ffffff',8,5)}for(const x of [-w/2,w/2]){b.box(x,-L/2-.05,.25,.06,L-.1,.16,'Wood',W);b.box(x,-L/2-.05,h-.12,.06,L-.1,.12,'Wood',W)}
 b.box(0,-.08,.25,w,.06,1.0,'Wood',W);b.box(0,-L,.25,w,.06,.45,'Wood',W);b.box(0,-L,h-.12,w,.06,.12,'Wood',W);b.box(0,-L/2-.05,.32,w-.08,L-.14,.24,'Cloth','f6efe0',{chamfer:.05});b.box(0,-L/2-.28,.40,w-.02,L-.62,.2,'Cloth',tint,{chamfer:.05});b.box(0,-.62,.545,w-.02,.2,.075,'Cloth','fff6e6',{chamfer:.02});b.box(0,-.36,.54,.72,.36,.14,'Cloth','fffaf0',{chamfer:.06})
 b.face([[-w/2,-L,h-.02],[w/2,-L,h-.02],[w/2,-.05,h-.02],[-w/2,-.05,h-.02]],'Cloth',tint);const V=(x,y0,y1,n)=>{for(let i=0;i<n;i++){const f=t=>[x+.035*sin(t*n*PI),lerp(y0,y1,t)],p=f(i/n),q=f((i+1)/n);b.face([[...p,.3],[...q,.3],[...q,h-.1],[...p,h-.1]],'Cloth',tint)}};for(const x of [-w/2,w/2]){V(x,-.1,-.5,5);V(x,-L+.05,-L+.28,3)}
 b.box(0,-L-.38,0,.95,.45,.42,'Wood','c99868');b.box(0,-L-.38,.42,1.0,.5,.1,'Wood',W);for(const x of [-.3,.3])b.box(x,-L-.38,0,.07,.52,.53,'Brass','ffffff');b.solid(0,-L/2,0,w,L,.7);b.solid(0,-L-.38,0,1,.5,.5)
}
function seat(b,w,tint,n){b.box(0,0,.12,w,.82,.26,'Wood',D);for(let i=0;i<n;i++)b.box(-w/2+.14+(w-.28)*(i+.5)/n,-.04,.36,(w-.28)/n-.02,.66,.17,'Cloth',tint,{chamfer:.05});b.box(0,.33,.36,w-.2,.2,.62,'Cloth',tint,{chamfer:.07});b.bar([-w/2+.1,.36,1.0],[w/2-.1,.36,1.0],.1,.14,'Wood',W);for(const s of [-1,1]){b.box(s*(w/2-.07),0,.12,.16,.8,.56,'Cloth',tint,{chamfer:.05});b.box(s*(w/2-.07),-.02,.67,.18,.84,.07,'Wood',W);for(const y of [-.36,.36])b.box(s*(w/2-.08),y,0,.1,.1,.14,'Wood',D)}b.solid(0,0,0,w,.82,.9)}
const sofa=(b,tint)=>{seat(b,2.1,tint,3);b.box(-.7,.12,.5,.4,.14,.36,'Cloth','e2b255',{chamfer:.05})},armchair=(b,tint)=>seat(b,1.0,tint,1)
function lowtable(b){b.box(0,0,.36,.7,1.2,.06,'Wood',W,{chamfer:.02});for(const x of [-.27,.27])for(const y of [-.5,.5])b.box(x,y,0,.08,.08,.36,'Wood',D);b.box(.05,.25,.42,.3,.22,.05,'Paint','28507c');b.box(.07,.24,.47,.26,.2,.045,'Paint','8b2f2a');b.at(0,-.3,.42,0,g=>{g.lathe([[.06,0],[.1,.05],[.1,.14],[.05,.2],[.06,.22]],12,'Brass','ffffff',{crease:45})});b.solid(0,0,0,.7,1.2,.45)}
function roundtable(b){b.lathe([[.72,.7],[.75,.73],[.75,.76],[.72,.79],[0,.79]],28,'Wood',W,{crease:35});b.lathe([[.4,0],[.36,.07],[.09,.14],[.07,.4],[.12,.6],[.3,.7]],14,'Wood',D,{crease:35});P.lamp(b,0,0,.79,.12,{light:false});b.box(.35,.1,.79,.3,.4,.015,'Scroll','ffffff');b.box(-.36,-.15,.79,.22,.3,.06,'Paint','2f6b4a');b.solid(0,0,0,1.2,1.2,.8)}
function study(b){b.box(0,0,.72,1.3,3.0,.07,'Wood',W,{chamfer:.02});for(const x of [-.5,.5])for(const y of [-1.3,1.3])b.box(x,y,0,.1,.1,.72,'Wood',D);b.box(0,0,.2,.08,2.6,.1,'Wood',D);for(const y of [-.75,.75])P.lamp(b,0,y,.79,.12,{light:false});for(const [x,y,a,c] of [[-.35,-1.1,8,'8b2f2a'],[.36,-.4,-12,'28507c'],[-.34,.35,20,'a8783a'],[.33,1.1,-6,'5a2a86']])b.at(x,y,.79,a,g=>{g.box(0,0,0,.24,.32,.05,'Paint',c);g.box(.4,0,0,.02,.02,.02,'Gold','ffffff')});b.solid(0,0,0,1.3,3,.8)}
function globe(b){b.lathe([[.32,0],[.28,.08],[.07,.16],[.05,.5],[.1,.56]],14,'Wood',D,{crease:35});b.hoop([0,0,1.0],.45,.025,[1,0,0],[0,.4,.92],'Gold','ffffff',32,6);b.ball(0,0,1.0,.38,'Paint','5f9fb0',18,12);b.solid(0,0,0,.8,.8,1.4)}
// Furniture is of life size in every house. The golem, its platform and the crane are as large as their hall.
const own=Object.fromEntries(Object.entries({table,bench,chair,trolley,chairstack,potplant,workbench,shelves,crystals,easel,crate,barrel,desk,bookcase,stack,wallcase,openbook,counter,bed,sofa,armchair,lowtable,roundtable,study,globe}).map(([n,f])=>[n,(b,...a)=>b.k===1?f(b,...a):b.life(g=>f(g,...a))]))
module.exports={...own,golem,platform,scaffold,crane}
