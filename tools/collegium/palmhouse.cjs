// The Glasshouse of the herbalists: a nave and a transept of glass about a dome, with lower houses in the four corners. A
// pool under the dome with a great palm by it, beds along the walks, benches for potting. Its doors are north and south.
const P=require('./parts.cjs'),F=require('./flora.cjs'),S=require('./furnish.cjs'),B=require('./buildings.cjs'),V=require('./gardens.cjs'),{theme:T}=require('./materials.cjs')
const {lerp,hash,random,PI,TAU}=require('./core.cjs'),{sin,cos,abs,max,min,round,hypot,sqrt}=Math
// Half the house's width and depth; half the nave's, its springing and its crown; the corner houses' eaves; the dome.
const X=11.5,Y=14,N=5.2,Z=5.6,C=Z+N,LOW=3.7,IN=5.0,I='Iron',G='3f9a86',DARK='2c6f62'

function glasshouse(b){
 B.grounded(b);const pane=(q,flip)=>b.face(flip?q.slice().reverse():q,'GlassTeal','ffffff'),bar=(p,q,k=.09)=>b.bar(p,q,k,k,I,G)
 b.face([[-X,-Y,.04],[X,-Y,.04],[X,Y,.04],[-X,Y,.04]],'Paving','ffffff')
 // The stone foot all round, open at the two doors.
 const foot=line=>b.sweep(line.map(p=>[...p,0]),[[-.25,0],[.16,0],[.16,.62],[.22,.66],[.22,.8],[-.28,.8],[-.28,.66],[-.25,.62]],'Ashlar',T.stone,{open:true})
 foot([[1.6,-Y],[X,-Y],[X,Y],[1.6,Y]]);foot([[-1.6,Y],[-X,Y],[-X,-Y],[-1.6,-Y]])
 // A vault of glass along an axis: from u0 to u1 along it, about v 0. `at(u,v,z)` turns it.
 const n=14,arch=Array.from({length:n+1},(_,i)=>{const a=PI*i/n;return [-N*cos(a),Z+N*sin(a)]})
 const vault=(at,u0,u1,flip)=>{const m=max(1,round(abs(u1-u0)/1.45));for(let j=0;j<=m;j++){const u=lerp(u0,u1,j/m),k=j%3?.09:.2;for(let i=0;i<n;i++)bar(at(u,...arch[i]),at(u,...arch[i+1]),k);if(j<m){const w=lerp(u0,u1,(j+1)/m);for(let i=0;i<n;i++)pane([at(u,...arch[i]),at(w,...arch[i]),at(w,...arch[i+1]),at(u,...arch[i+1])],flip)}}
  for(let i=0;i<=n;i+=1)bar(at(u0,...arch[i]),at(u1,...arch[i]),i%7?.08:.16);b.bar(at(u0,0,C+.1),at(u1,0,C+.1),.2,.2,'Gold','ffffff')}
 const along=(u,v,z)=>[v,u,z],across=(u,v,z)=>[u,v,z]
 vault(along,-Y,-N,false);vault(along,N,Y,false);vault(across,-X,-N,true);vault(across,N,X,true)
 // The gable ends: glass with a fan of bars; at the two doors a porch of stone.
 const gable=(at,u,flip,door)=>{const q=[at(u,-N,.8),at(u,N,.8),...arch.slice().reverse().map(([v,z])=>at(u,v,z))]
  if(door)for(const s of [-1,1])pane([at(u,s*1.5,.8),at(u,s*N,.8),at(u,s*N,Z),at(u,s*1.5,Z)],flip===(s>0));else pane([at(u,-N,.8),at(u,N,.8),at(u,N,Z),at(u,-N,Z)],flip)
  pane(arch.slice().reverse().map(([v,z])=>at(u,v,z)),flip)
  for(const v of [-N,-3.5,-1.75,0,1.75,3.5,N])if(!(door&&abs(v)<1.8))bar(at(u,v,.8),at(u,v,Z),abs(v)===N?.2:.09);for(const z of [2.6,4.1])for(const s of [-1,1])bar(at(u,s*(door?1.5:0),z),at(u,s*N,z));bar(at(u,-N,Z),at(u,N,Z),.2);for(let i=1;i<8;i++){const a=PI*i/8;bar(at(u,1.5*cos(a),Z+1.5*sin(a)),at(u,N*cos(a),Z+N*sin(a)))}for(let i=0;i<8;i++){const a=PI*i/8,c=PI*(i+1)/8;b.bar(at(u,1.5*cos(a),Z+1.5*sin(a)),at(u,1.5*cos(c),Z+1.5*sin(c)),.12,.12,'Gold','ffffff')}}
 gable(along,-Y,false,true);gable(along,Y,true,true);gable(across,-X,true,false);gable(across,X,false,false)
 for(const s of [-1,1])b.at(0,s*Y,0,s>0?180:0,g=>{const q=P.open(0,2.2,.04,2.3,{door:'hung'});P.wall(g,-1.7,1.7,0,4.3,[q],{t:.5,y:-.25,back:true,inner:'Ashlar'});for(const e of [0,180])g.at(0,e?.25:-.25,0,e,k=>P.surround(k,q,{sill:false,w:.3,proud:.12}));P.crown(g,[[-1.7,-.25,3.85],[1.7,-.25,3.85]],.8,{closed:false});for(const x of [-1.7,1.7])g.face(x<0?[[x,.25,0],[x,-.25,0],[x,-.25,4.3],[x,.25,4.3]]:[[x,-.25,0],[x,.25,0],[x,.25,4.3],[x,-.25,4.3]],'Ashlar',T.stone);P.hung(g,q,{y:0,wood:false,tint:DARK});for(const x of [-1.45,1.45])P.sconce(g,x,2.7,{y:-.25,light:x<0,range:7});P.finial(g,0,0,4.6,.7);g.box(0,0,4.3,3.6,.7,.16,'Trim',T.trim)
  for(const e of [-1,1]){g.solid(e*1.4,0,0,.6,.6,4);g.solid(e*(X+1.6)/2,0,0,X-1.6,.5,5);g.at(e*2.6,-1.1,0,0,k=>{P.pot(k,0,0,0,1.15);F.cypress(k,4+e,2.7);k.solid(0,0,0,.9,.9,2)})}g.solid(0,0,3.4,2.4,.5,1)})
 for(const s of [-1,1])b.solid(s*X,0,0,.5,2*Y+.4,5)
 // The four corner houses: a lean roof from the nave's shoulder to low eaves.
 for(const sx of [-1,1])for(const sy of [-1,1]){const p=(x,y,z)=>[sx*x,sy*y,z],f=sx*sy<0,k=5,m=6,zt=4.95
  // Its roof is a hip that rises to the corner by the crossing.
  pane([p(N,N,zt),p(N,Y,LOW),p(X,Y,LOW)],!f);pane([p(N,N,zt),p(X,Y,LOW),p(X,N,LOW)],!f);b.bar(p(N,N,zt),p(X,Y,LOW),.16,.16,I,G)
  for(let i=0;i<=k;i++){const x=lerp(N,X,i/k);b.bar(p(x,Y,.8),p(x,Y,LOW),i%k?.08:.2,i%k?.08:.2,I,G);b.bar(p(x,Y,LOW),p(x,lerp(N,Y,i/k),lerp(zt,LOW,i/k)),.08,.08,I,G)}for(let i=0;i<=m;i++){const y=lerp(N,Y,i/m);b.bar(p(X,y,.8),p(X,y,LOW),i%m?.08:.2,i%m?.08:.2,I,G);b.bar(p(X,y,LOW),p(lerp(N,X,i/m),y,lerp(zt,LOW,i/m)),.08,.08,I,G)}
  pane([p(N,Y,.8),p(X,Y,.8),p(X,Y,LOW),p(N,Y,LOW)],!f);pane([p(X,N,.8),p(X,Y,.8),p(X,Y,LOW),p(X,N,LOW)],f);for(const z of [2.2,LOW]){b.bar(p(N,Y,z),p(X,Y,z),z>3?.18:.08,z>3?.18:.08,I,G);b.bar(p(X,N,z),p(X,Y,z),z>3?.18:.08,z>3?.18:.08,I,G)}
  // Posts between it and the nave, with a rail of iron lace.
  for(let i=1;i<4;i++){const y=lerp(N,Y,i/3.0);if(i<3){P.column(b,sx*N,sy*y,0,Z,.15,{tint:'3f9a86'});b.solid(sx*N,sy*y,0,.4,.4,Z)}}P.column(b,sx*(X-3.2),sy*N,0,Z,.15,{tint:'3f9a86'});b.solid(sx*(X-3.2),sy*N,0,.4,.4,Z);P.column(b,sx*N,sy*N,0,C,.3,{gilt:true});b.solid(sx*N,sy*N,0,.8,.8,C)
  bar(p(N,N,Z),p(N,Y,Z),.2);bar(p(N,N,Z),p(X,N,Z),.2);pane([p(N,N,zt),p(N,Y,LOW),p(N,Y,Z),p(N,N,Z)],f);pane([p(N,N,zt),p(X,N,LOW),p(X,N,Z),p(N,N,Z)],!f)}
 // The crossing: four arches, a square cornice, and the dome with its lantern.
 for(const [at,u] of [[along,-N],[along,N],[across,-N],[across,N]]){for(let i=0;i<n;i++)b.bar(at(u,...arch[i]),at(u,...arch[i+1]),.26,.3,I,DARK);for(const s of [-1,1]){const l=arch.filter(([v])=>v*s>=-1e-6).map(([v,z])=>at(u,v,z));const q=[...l,at(u,s*N,C+.35),at(u,0,C+.35)];const o=s>0?l.slice().reverse():l;for(let i=0;i<o.length-1;i++)b.sheet([o[i],o[i+1],at(u,s*N,C+.35)],'GlassTeal','ffffff');b.sheet([o[0],at(u,s*N,C+.35),at(u,0,C+.35)],'GlassTeal','ffffff')}}
 const R=N-.1,top=C+.35;b.sweep([[-N,-N],[N,-N],[N,N],[-N,N]].map(p=>[...p,top]),[[-.3,0],[.12,0],[.2,.12],[.2,.34],[.1,.42],[-.3,.42]],'Trim',T.trim,{closed:true})
 {const k=48,q=i=>{const a=TAU*i/k;return [R*cos(a),R*sin(a)]},e=i=>{const a=TAU*i/k,r=N/max(abs(cos(a)),abs(sin(a)));return [r*cos(a),r*sin(a)]};for(let i=0;i<k;i++){b.face([[...q(i),top+.4],[...e(i),top+.4],[...e(i+1),top+.4],[...q(i+1),top+.4]],'Seam',T.copper);b.face([[...q(i+1),top],[...e(i+1),top],[...e(i),top],[...q(i),top]],'Trim','f1dcb4')}}
 const D0=top+.4,prof=[[R,0],[R+.05,1.3],[R+.1,1.5],[R*.985,2.5],[R*.90,3.7],[R*.74,4.9],[R*.50,6.0],[R*.28,6.8],[1.0,7.2]],ribs=24
 b.lathe([[R+.02,D0-.02],[R+.22,D0+.04],[R+.22,D0+.2],[R,D0+.26]],48,'Trim',T.trim,{crease:35})
 for(let i=0;i<ribs;i++){const a=TAU*i/ribs,c=TAU*(i+1)/ribs,p=([r,z],t)=>[r*cos(t),r*sin(t),D0+z];for(let j=0;j<prof.length-1;j++){pane([p(prof[j],a),p(prof[j],c),p(prof[j+1],c),p(prof[j+1],a)]);b.bar(p(prof[j],a),p(prof[j+1],a),i%3?.09:.2,i%3?.09:.2,I,i%3?G:DARK)}for(const j of [1,2,4,6])b.bar(p(prof[j],a),p(prof[j],c),j===2?.2:.08,j===2?.2:.08,j===2?'Gold':I,j===2?'ffffff':G)}
 b.at(0,0,D0+7.2,0,g=>{g.lathe([[1.15,-.05],[1.15,.12],[.95,.18]],24,'Gold','ffffff',{crease:35});g.lathe([[.9,.15],[.9,1.5]],16,'GlassTeal','ffffff');for(let i=0;i<8;i++){const a=TAU*i/8;g.bar([.9*cos(a),.9*sin(a),.15],[.9*cos(a),.9*sin(a),1.5],.1,.1,I,DARK)}g.lathe([[1.1,1.5],[1.1,1.62],[.85,2.0],[.4,2.5],[.12,2.75],[0,2.8]],24,'Seam',T.copper,{crease:50});P.finial(g,0,0,2.75,1.0);P.crystal(g,0,0,.8,.4)})
 // ---- What grows in it.
 const go=random(93),z=V.pool(b,0,0,2.7,{lobe:a=>1+.07*cos(4*a)});for(let i=0;i<14;i++){const a=go()*TAU,r=.9+1.5*go();V.lily(b,r*cos(a),r*sin(a),z,.25+.25*go(),go()*360,['6f9c48','7fab50','8fae58'][i%3]);if(i%3===0)V.lotus(b,r*cos(a),r*sin(a),z+.03,1.1+.4*go(),['ffd3ea','e9d4ff','fff4f8'][i%3])}
 b.at(0,0,0,0,g=>{g.lathe([[.62,.05],[.6,.6],[.3,.8],[.26,1.5],[.5,1.75],[.95,2.0],[1.0,2.12],[.2,2.0]],24,'Trim',T.trim,{crease:38});P.crystal(g,0,0,2.75,.38,'Aether');g.light(0,0,2.8,{range:12,power:2.0,color:'8ff0e0'})})
 // Palms as tall as the nave.
 const palm=(x,y,h,seed)=>{const g=random(seed*37+5),lean=[.5*(g()-.5),.5*(g()-.5)],p=Array.from({length:7},(_,i)=>{const t=i/6;return [x+lean[0]*t*t*1.6,y+lean[1]*t*t*1.6,h*t]});F.tube(b,p,p.map((_,i)=>lerp(.26,.15,i/6)),10,'d8b48a');const e=p[6];b.at(e[0],e[1],e[2]-.15,0,k=>{F.frond(k,0,0,0,2.6,seed);F.frond(k,0,0,.1,2.0,seed+9)});b.solid(x,y,0,.5,.5,3)}
 for(const [x,y,h,q] of [[-3.6,3.6,8.2,1],[3.6,-3.6,8.8,2],[3.7,3.6,6.8,3],[-3.6,-3.7,7.2,4]]){b.at(x,y,0,0,g=>{g.lathe([[1.0,0],[1.0,.40],[1.1,.44],[1.1,.54],[.86,.54],[.86,.42]],28,'Trim',T.trim,{crease:35});g.lathe([[.87,.44],[0,.47]],28,'Foliage','8a6444');g.solid(0,0,0,1.9,1.9,.6)});for(let i=0;i<6;i++){const a=TAU*i/6+q;F.fern(b,x+.6*cos(a),y+.6*sin(a),.42,.5,i+q*7)}palm(x,y,h,q)}
 // Beds along the nave and the transept, in curbs of stone: each of one kind, in drifts.
 const bed=(x,y,w,d,kind,seed)=>{for(const [u,v,a,c] of [[x,y-d/2,w,.16],[x,y+d/2,w,.16],[x-w/2,y,.16,d+.16],[x+w/2,y,.16,d+.16]])b.box(u,v,0,a,c,.5,'Trim',T.trim,{skip:'b',chamfer:.035});b.box(x,y,0,w-.1,d-.1,.42,'Foliage','8a6444',{skip:'b'});b.solid(x,y,0,w+.1,d+.1,.6)
  const r=random(seed*101+7),k=max(3,round(w*d*1.25));for(let i=0;i<k;i++){const u=x+(r()-.5)*(w-.6),v=y+(r()-.5)*(d-.6),e=.45+.35*r();if(kind===0)F.blooms(b,u,v,.4,e,i+seed*31,['c79af0','f2a3cf','ffd27a','9be0d0'][(seed+(i%5===0?1:0))%4]);else if(kind===1)F.fern(b,u,v,.4,e*1.6,i+seed*17);else if(kind===2)F.shrub(b,u,v,.4,e,i+seed*13);else if(kind===3)glow(b,u,v,.42,e*1.3,i+seed);else{F.frond(b,u,v,.4,1.1+e,i+seed*19)}}}
 for(const s of [-1,1]){const y=s*9.5;bed(-2.9,y,2.4,6.6,0,s+3);bed(2.9,y,2.4,6.6,s>0?1:0,s+6);for(const e of [-1,1])bed(e*9.0,s*2.9,3.6,2.2,e>0?3:4,s*2+e+9)}
 for(const s of [-1,1])for(const e of [-1,1])bed(e*10.4,s*9.9,1.5,6.6,[1,2,0,3][(s+1)+(e+1)/2],s+e*3+20)
 // Benches for potting in the corner houses, with their shelves, and seats by the pool.
 for(const [x,y,a,i] of [[7.4,8.0,90,1],[-7.4,-8.0,-90,2],[7.4,-11.2,90,2],[-7.4,11.2,-90,1]])b.at(x,y,.04,a,g=>g.life(q=>S.workbench(q,i),1.12));for(const [x,y,a] of [[7.2,11.8,90],[-7.2,-11.8,-90],[-7.4,7.4,-90],[7.4,-7.4,90]])b.at(x,y,.04,a,g=>g.life(q=>pots(q,round(x+y)),1.12))
 for(const a of [0,180])V.seat(b,0,0,3.75,a-24,a+24);for(const [x,y] of [[0,7.4],[0,-7.4],[0,11.4],[0,-11.4],[7.6,0],[-7.6,0]])P.hanging(b,x,y,C-.1,3.4,.36,{range:12,power:1.5,light:abs(y)!==11.4});for(const s of [-1,1])for(const e of [-1,1]){P.hanging(b,s*8.2,e*9.4,4.1,.5,.24,{range:8,power:1});F.ivy(b,s*N,e*10.2-.4,Z+.1,1.6,3.2,round(s*3+e)+60,{n:26});basket(b,s*2.9,e*9.4,s+e+5)}
 b.light(0,0,9,{range:18,power:2.2,color:'ffe2b0'})
}
// Mushrooms that give a light of their own: a stem that leans, a cap that is no true round, gills that shine below it and
// pale spots on its crown. Larger ones have more faces, so that their rims stay round from near by.
function skin(b,at,n,rows,mat,tint){
 const N=(i,v)=>{const e=.004,[p,q,r,s]=[at(i-e,v),at(i+e,v),at(i,max(0,v-e)),at(i,min(1,v+e))],[a,c]=[q.map((x,k)=>x-p[k]),s.map((x,k)=>x-r[k])],m=[a[1]*c[2]-a[2]*c[1],a[2]*c[0]-a[0]*c[2],a[0]*c[1]-a[1]*c[0]],l=hypot(...m);return l>1e-9?m.map(x=>x/l):[0,0,1]}
 for(let j=0;j<rows;j++)for(let i=0;i<n;i++){const q=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([x,y])=>[x/n,y/rows]),last=tint.top&&j===rows-1,k=last?[0,1,3]:[0,1,2,3],c=k.map(x=>q[x]);b.face(c.map(x=>at(...x)),mat,'ffffff',{normals:c.map(x=>N(x[0],min(x[1],.985))),tints:c.map(x=>tint.of(x[1]))})}
}
const blend=(a,c,t)=>[0,2,4].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(c.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('')
function glow(b,x,y,z,r,seed){
 const go=random(seed*71+3)
 for(let i=0;i<3;i++){
  const a=go()*TAU,d=i?.22*r*2:0,h=r*(.5+.6*go()),c=r*(.28+.2*go()),n=c>.55?30:c>.28?20:14,rows=c>.28?6:4,f=go()*TAU,g=go()*TAU,lean=.16*h,[rim,crown]=[['e6c8ff','9a62e0'],['c4f4ff','3f9fe6'],['ffd0ee','c060c8']][(seed+i)%3]
  const round=t=>1+.05*sin(2*t+f)+.035*sin(3*t+g)+.015*sin(7*t+f),stem=v=>[lean*v*v*cos(f),lean*v*v*sin(f)]
  b.at(x+d*cos(a),y+d*sin(a),z,0,q=>{
   // The stem, wide at its foot, with a ring under the cap.
   skin(q,(u,v)=>{const t=u*TAU,w=c*(.19+.13*(1-v)**3+.04*v**6),[e,s]=stem(v);return [e+w*cos(t),s+w*sin(t),v*(h+c*.12)]},c>.28?12:8,5,'Trim',{of:v=>blend('d8b48c','fff4e2',v)})
   const [e,s]=stem(1)
   // The cap: its rim turned in, high in the middle. Then the gills, which shine.
   skin(q,(u,v)=>{const t=u*TAU,m=v*PI*.56-.19,k=v>=1?0:max(0,cos(m)/cos(0))*(1-.04*v);return [e+c*k*round(t)*cos(t),s+c*k*round(t)*sin(t),h+c*(.1+.62*sin(m)+.05*(1-v)*sin(4*t+g))]},n,rows,'Glowcap',{top:true,of:v=>blend(rim,crown,min(1,v*1.5))})
   skin(q,(u,v)=>{const t=-u*TAU,k=.965*(1-v*.8);return [e+c*k*round(t)*cos(t),s+c*k*round(t)*sin(t),h+c*(.0+.16*v+.05*(1-v)*sin(4*t+g))]},n,1,'Aether',{of:()=>'ffffff'})
   if(c>.2)for(let j=0;j<7;j++){const t=j*2.4+f,v=.3+.1*(j%5),m=v*PI*.56-.19,k=cos(m)*(1-.04*v),w=c*(.05+.05*hash(j,seed)),P=[e+c*k*round(t)*cos(t),s+c*k*round(t)*sin(t),h+c*(.1+.62*sin(m)+.05*(1-v)*sin(4*t+g))],up=[cos(t)*cos(m)*.62,sin(t)*cos(m)*.62,sin(m)],l=hypot(...up),o=up.map(x=>x/l),A=[-sin(t),cos(t),0],B=[o[1]*A[2]-o[2]*A[1],o[2]*A[0]-o[0]*A[2],o[0]*A[1]-o[1]*A[0]];q.face(Array.from({length:8},(_,i)=>{const z=TAU*i/8;return P.map((x,y)=>x+o[y]*c*.012+w*(A[y]*cos(z)+B[y]*sin(z)))}),'Pearl','ffffff',{normal:o})}
  })
 }
}
// A stand of three steps with young plants in their pots.
function pots(b,seed){for(let k=0;k<3;k++){b.box(0,.45-k*.42,0,2.2,.4,1.25-k*.42,'Wood',k%2?'d9a878':'c99a6c');for(let i=0;i<5;i++){const x=-.86+i*.43;b.at(x,.45-k*.42,1.25-k*.42,0,g=>{g.lathe([[.09,0],[.14,.2],[.155,.2],[.155,.24],[.12,.24],[0,.2]],10,'Paint','c9764a',{crease:40})});const z=1.25-k*.42+.2;(i+k+seed)%3?F.fern(b,x,.45-k*.42,z,.26,i+k*5+seed):F.blooms(b,x,.45-k*.42,z,.2,i+k*7+seed,['f2a3cf','ffd27a','c79af0'][(i+k)%3])}}b.solid(0,.05,0,2.2,1.3,1.3)}
// A basket that hangs from the vault, full and trailing.
function basket(b,x,y,seed){const z=5.4;b.bar([x,y,10.2-.4],[x,y,z+.7],.03,.03,'Brass','ffffff');for(let i=0;i<3;i++){const a=TAU*i/3;b.bar([x,y,z+.75],[x+.45*cos(a),y+.45*sin(a),z],.025,.025,'Brass','ffffff')}b.at(x,y,z-.42,0,g=>g.lathe([[.05,0],[.3,.08],[.46,.3],[.5,.44],[0,.40]],16,'Wood','a87850',{crease:50}));F.clump(b,x,y,z+.1,[.62,.62,.35],16,seed+30,{size:.5,up:.6,least:-.5,droop:.5,tint:'dcecb0'});F.clump(b,x,y,z+.2,[.5,.5,.3],8,seed+40,{mat:'Blossom',size:.4,up:.6,least:-.3,dark:.8,tint:['f2a3cf','c79af0','ffd9a0'][abs(seed)%3]})}
module.exports={glasshouse,glow,pots,size:{X,Y}}
