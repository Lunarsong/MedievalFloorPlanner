// The gardens of the isles. Each house keeps its own: Rowan a fire ring among red berried trees, Briar a
// rose maze and an arbour, Wren a lily pool under willows, Lark a meadow with a ring of chimes, and the
// Faculty a clipped garden with a moon pool. Places are from the middle of the isle, the lawn is z 0.
const {random,unit,add,lerp,hash,PI,TAU}=require('./core.cjs'),P=require('./parts.cjs'),F=require('./flora.cjs'),B=require('./buildings.cjs'),{theme:T}=require('./materials.cjs')
const {sin,cos,max,min,round,hypot,ceil}=Math,D=180/PI
const on=(x,y,r,a)=>[x+r*cos(a),y+r*sin(a)]
// A seat of stone that follows a ring; from and to in degrees.
function seat(b,x,y,r,from,to){b.at(x,y,0,0,g=>{g.lathe([[r+.16,0],[r+.16,.36],[r+.26,.40],[r+.28,.47],[r+.24,.50],[r-.24,.50],[r-.28,.47],[r-.26,.40],[r-.16,.36],[r-.16,0]].map(p=>p),max(8,round((to-from)/6)),'Trim',T.trim,{from,to,crease:30});for(const a of [from,to]){const t=a/D;g.at(...on(0,0,r,t),0,a,h=>h.box(0,0,0,.66,.2,.54,'Trim','f6e2b8',{chamfer:.05}))}})
 for(let i=0,n=ceil((to-from)/24);i<n;i++){const a=(from+(to-from)*(i+.5)/n)/D;b.solid(x+r*cos(a),y+r*sin(a),0,.6,r*(to-from)/D/n,.5,{yaw:a*D})}}
// An arch of iron under roses, across a walk that runs along y.
function arch(b,x,y,yaw,w,h,seed,bloom){const go=random(seed*91+3),r=w/2,c=h-r
 b.at(x,y,0,yaw,g=>{for(const e of [-.28,.28]){for(const s of [-1,1])g.bar([s*r,e,0],[s*r,e,c],.06,.06,'Iron','3c5a4c');g.hoop([0,e,c],r,.035,[1,0,0],[0,0,1],'Iron','3c5a4c',20,6,0,PI)}
  const n=46;for(let i=0;i<n;i++){const u=(i+.5)/n*(2*c+PI*r),p=u<c?[-r,u]:u<c+PI*r?[-r*cos((u-c)/r),c+r*sin((u-c)/r)]:[r,2*c+PI*r-u],o=unit([p[0],0,max(.1,p[1]-c*.6)]),k=.74+.36*go(),at=[p[0]+o[0]*.04,(go()-.5)*.6,p[1]+o[2]*.04],d=unit([o[2]*(go()-.5)*2+o[0]*.3,(go()-.5)*1.4,.5+o[2]*.1])
   F.spray(g,'Ivy',Math.floor(go()*4),at,d,o,.55+.3*go(),.6,()=>unit(add(o,[0,(go()-.5)*.3,.2])),F.tone('f0ffd0',k*.75),F.tone('ffffdc',k),.1)
   if(i%2===0){const e=.36+.2*go();F.spray(g,'Blossom',Math.floor(go()*4),add(at,[o[0]*.08,0,o[2]*.08]),unit([(go()-.5)+o[0],(go()-.5),.4+o[2]*.3]),o,e,e,()=>unit(add(o,[0,0,.3])),F.tone(bloom[i%bloom.length],.78),F.tone(bloom[i%bloom.length],1),.1)}}
  for(const s of [-1,1])g.solid(s*r,0,0,.3,.8,2)})}
const ring=(b,x,y,r,gaps,w,h,seed,o)=>{const n=max(8,round(r*4.2));for(let i=0;i<n;i++){const a=TAU*i/n,c=TAU*(i+1)/n,m=(a+c)/2;if(gaps.some(([g,k])=>Math.abs(Math.atan2(sin(m-g/D),cos(m-g/D)))*r<k/2))continue;const p=on(x,y,r,a),q=on(x,y,r,c);F.hedge(b,p,q,w,h,seed+i,o);b.solid((p[0]+q[0])/2,(p[1]+q[1])/2,0,hypot(q[0]-p[0],q[1]-p[1]),w*.8,h,{yaw:Math.atan2(q[1]-p[1],q[0]-p[0])*D})}}
// A pool with a rounded kerb. `at` gives the outline's radius by the angle.
function pool(b,x,y,r,o={}){const n=56,k=o.lobe||(()=>1),p=Array.from({length:n},(_,i)=>{const a=TAU*i/n;return [...on(x,y,r*k(a),a),0]}),z=.30
 b.sweep(p,[[0,-.3],[.34,-.3],[.36,.28],[.30,.36],[.22,.40],[-.10,.40],[-.17,.36],[-.20,.28],[-.20,-.3]],'Trim',T.trim,{closed:true,smooth:true})
 for(let i=0;i<n;i++)b.face([[x,y,z],[p[i][0],p[i][1],z],[p[(i+1)%n][0],p[(i+1)%n][1],z]],'Water','ffffff')
 for(let i=0;i<n;i++)b.face([[x,y,.05],[p[i][0],p[i][1],.05],[p[(i+1)%n][0],p[(i+1)%n][1],.05]],'Marble','8fcac4')
 for(let i=0;i<16;i++){const a=TAU*(i+.5)/16,q=on(x,y,r*k(a)+.08,a);b.solid(...q,0,.55,TAU*r/16*1.1,.6,{yaw:a*D})}return z}
function lily(b,x,y,z,r,turn,tint){const n=14;b.at(x,y,z+.012+.004*r,turn,g=>{for(let i=0;i<n;i++){const a=.22+(TAU-.44)*i/n,c=.22+(TAU-.44)*(i+1)/n;g.face([[0,0,0],[r*cos(a),r*sin(a),.012],[r*cos(c),r*sin(c),.012]],'Foliage',tint,{normals:[[0,0,1],unit([cos(a)*.2,sin(a)*.2,1]),unit([cos(c)*.2,sin(c)*.2,1])]})}})}
// A lotus: four rows of cupped petals that open from a closed heart, each drawn to a point and paler toward its foot.
function lotus(b,x,y,z,s,tint){
 const ROWS=[[9,.30,.05,.34,.088],[8,.25,.11,.62,.084],[7,.18,.17,.95,.074],[5,.10,.20,1.25,.058]],N=5,M=4
 ROWS.forEach(([n,far,high,curl,wide],row)=>{for(let i=0;i<n;i++){
  const a=TAU*(i+row*.37)/n+.16*(hash(i,row*7+round(x*9))-.5),d=[cos(a),sin(a)],t=[-sin(a),cos(a)],e=.94+.12*hash(i+3,row)
  // Along the petal it leans out and comes up to its tip; across it the edges stand higher than the middle.
  const at=(j,k)=>{const u=j/N,v=2*k/M-1,w=wide*Math.sin(PI*min(1,.10+.90*u))**.7*(u>.999?0:1),f=.018+far*e*u*(1-.22*u*curl),h=.02+high*u+far*curl*u*u*.85+.35*w*v*v;return [x+s*(d[0]*f+t[0]*w*v),y+s*(d[1]*f+t[1]*w*v),z+s*h]}
  const slope=(j,k)=>{const A=at(min(N-.02,j+.3),k),B=at(max(0,j-.3),k),C=at(min(j,N-.2),k+.3),E=at(min(j,N-.2),k-.3),p=A.map((q,m)=>q-B[m]),q=C.map((r,m)=>r-E[m]),o=unit([p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]]);return o[2]<0?o.map(r=>-r):o}
  for(let j=0;j<N;j++)for(let k=0;k<M;k++){const c=F.tone(tint,(.80+.07*row)*(1.04-.16*j/N));const l=j===N-1?[[j,k],[j,k+1],[N,2]]:[[j,k],[j,k+1],[j+1,k+1],[j+1,k]]
   b.sheet(l.map(([J,K])=>at(J,K)),'Petal',c,{normals:l.map(([J,K])=>slope(J,K))})}}})
 b.ball(x,y,z+s*.10,s*.042,'Aether','ffffff',10,7)}
const FACULTY_POOL=[-2,-23.4]
const gardens={
 rowan(b,hx,s){const c=[hx,-9.5],go=random(41)
  b.at(...c,.03,0,g=>{g.lathe([[1.25,0],[1.25,.16],[1.0,.2],[.96,.34],[.62,.46],[.46,.7],[.52,.84],[.86,.94]],28,'Trim',T.trim,{crease:32});g.lathe([[.5,.86],[1.0,1.0],[1.24,1.26],[1.30,1.42],[1.22,1.43],[1.06,1.26],[.1,1.16]],32,'Brass','ffffff',{crease:40});for(let i=0;i<26;i++){const a=go()*TAU,r=.9*Math.sqrt(go());g.ball(r*cos(a),r*sin(a),1.22+.10*go(),.12+.10*go(),i%3?'Ember':'Iron',i%3?'ffffff':'2c2622',7,5)}g.solid(0,0,0,2,2,1.4);g.light(0,0,2.0,{range:13,power:3,color:'ffa347'})})
  for(let i=0;i<4;i++)seat(b,...c,3.5,i*90+22,i*90+68)
  // Old stones with a word of light on each.
  const O=[hx-s*15,-15.5];for(let i=0;i<7;i++){const a=TAU*i/7+.2,p=on(...O,3.5,a),h=1.7+.9*go(),w=.42+.1*go();b.at(p[0],p[1],-.2,a*D+90+12*(go()-.5),g=>{const n=10,out=Array.from({length:n},(_,k)=>{const t=TAU*k/n,e=.86+.22*go();return [w*cos(t)*e,w*.55*sin(t)*e]}),at=(k,u)=>{const f=(1-.30*u)*(u>.9?.72:1);return [out[k%n][0]*f+.07*u,out[k%n][1]*f,h*u+.05*(u>.5?out[k%n][0]:0)]},U=[0,.22,.55,.9,1];for(let j=0;j<4;j++)for(let k=0;k<n;k++){const N=q=>unit([out[q%n][0],out[q%n][1]*3,j===3?.6:.12]);g.face([at(k,U[j]),at(k+1,U[j]),at(k+1,U[j+1]),at(k,U[j+1])],'Rock','f2e6d0',{normals:[N(k),N(k+1),N(k+1),N(k)]})}g.face(Array.from({length:n},(_,k)=>at(k,1)),'Rock','f6ead2')
    for(const [x0,z0,x1,z1] of [[[0,.45,0,.78],[0,.78,.10,.66],[0,.62,.10,.5]],[[-.1,.45,.1,.75],[.1,.45,-.1,.75]],[[0,.42,0,.8],[-.1,.7,.1,.6]],[[-.09,.45,-.09,.75],[-.09,.75,.09,.55],[.09,.55,.09,.78]]][i%4]){for(const e of [-1])g.bar([x0*1.3+.05,e*w*.52,h*z0],[x1*1.3+.05,e*w*.50,h*z1],.035,.05,'Ember','ffffff')}g.solid(0,0,0,w*1.7,w,h)})}
  return [[...O,5]]},
 briar(b,hx,s){const c=[hx,-9.5],rose=['ff6f9f','ffc2d4','e63e68','ffe6da'],M=[hx-s*18,-13.5]
  b.at(...c,.03,0,g=>B.fountain(g,0,0,1.7));for(let i=0;i<4;i++)seat(b,...c,3.7,i*90+28,i*90+62)
  const bed=(r,g,h,k)=>ring(b,...M,r,g,.62,h,k,{size:.34});bed(5.6,[[s>0?35:145,1.7]],1.25,3);bed(3.9,[[s>0?215:325,1.6]],1.25,60);bed(2.2,[[s>0?20:160,1.5]],1.0,90)
  for(const [r,n,h] of [[5.6,30,1.2],[3.9,20,1.2],[2.2,10,.95]])for(let i=0;i<n;i++){const a=TAU*(i+hash(i,r)*.6)/n;if(Math.abs(sin((a-((r===3.9?215:35)+(s>0?0:110))/D)/2))*2*r<1.1)continue;const p=on(...M,r+(hash(r,i)-.5)*.4,a);F.clump(b,p[0],p[1],h-.06,[.26,.26,.18],4,i+round(r*9),{mat:'Blossom',tint:rose[(i+round(r))%4],size:.42,up:.8,least:.2,dark:.8})}
  b.at(...M,0,0,g=>{g.lathe([[.62,0],[.62,.14],[.42,.2],[.24,.34],[.2,.62],[.5,.86],[.62,1.1],[.56,1.12],[.1,1.0]],24,'Trim',T.trim,{crease:35});g.solid(0,0,0,1,1,1.1);F.blooms(g,0,0,.95,.55,5,'ff5f8f')})
  for(let i=0;i<5;i++)arch(b,hx,-15.0-i*.95,0,2.5,2.9,i+1,rose);for(const [x,y,a] of [[hx+s*6.3,-7.6,90]])arch(b,x,y,a,2.7,3,9,rose)
  return [[...M,7],[hx,-17,3]]},
 wren(b,hx,s){const c=[hx,-9.5],go=random(77),Q=[hx-s*16.5,-13.5],lobe=a=>1+.13*sin(2*a+.6)+.08*sin(3*a+2)
  b.at(...c,.03,0,g=>{const z=pool(g,0,0,1.7);g.lathe([[.5,0],[.3,.4],[.22,.9],[.5,1.1],[.78,1.32],[.7,1.34],[.1,1.24]],24,'Trim',T.trim,{crease:40});P.disc(g,0,0,1.31,0,.7,'Water','ffffff',24);P.crystal(g,0,0,2.1,.24);for(let i=0;i<5;i++)lily(g,...on(0,0,1.05+.3*go(),i*1.3),z,.2+.1*go(),i*70,'6f9c48');g.light(0,0,2.1,{range:9,power:1.6,color:'7be6ff'})});for(let i=0;i<4;i++)seat(b,...c,3.7,i*90+28,i*90+62)
  const z=pool(b,...Q,4.7,{lobe});for(let i=0;i<34;i++){const a=go()*TAU,r=4.3*Math.sqrt(go()),p=on(...Q,r*lobe(a)*.95,a);if(Math.abs(p[1]-Q[1])<.75)continue;lily(b,...p,z,.26+.26*go(),go()*360,['6f9c48','7fab50','5f8c44','8fae58'][i%4]);if(i%4===0)lotus(b,p[0],p[1],z+.03,1.15+.5*go(),['ffd3ea','e9d4ff','fff4f8'][i%3])}
  // Stones to step on, from kerb to kerb.
  for(let i=0;i<7;i++){const x=Q[0]-4.5+i*1.5,y=Q[1]+.28*sin(i*1.9);b.at(x,y,-.2,i*50,g=>{g.lathe([[.56,0],[.58,.52],[.52,.60],[0,.61]],11,'Trim','f3dfb6',{crease:50})})}b.solid(Q[0],Q[1],0,9.6,1.5,.41)
  for(let i=0;i<22;i++){const a=i*2.4,p=on(...Q,4.7*lobe(a)+.75+.6*go(),a);if(Math.abs(p[1]-Q[1])<1.2)continue;i%3===0?F.meadow(b,p[0],p[1],0,.95,2,i):i%3===1?F.fern(b,p[0],p[1],0,.75,i):F.shrub(b,p[0],p[1],0,.45,i)}
  b.light(Q[0],Q[1],1.3,{range:9,power:1.2,color:'6fe0e6'});return Object.assign([[...Q,6.4]],{pools:[[...Q,4.7,lobe]]})},
 lark(b,hx,s){const c=[hx,-9.5],C=[hx-s*16,-14.5],go=random(19)
  b.at(...c,.03,0,g=>{g.lathe([[1.2,0],[1.2,.15],[.9,.2],[.5,.4],[.38,.95],[.6,1.12],[.64,1.22],[0,1.24]],24,'Trim',T.trim,{crease:35});P.armillary(g,0,0,2.15,.85);g.solid(0,0,0,1.8,1.8,2)});for(let i=0;i<4;i++)seat(b,...c,3.7,i*90+28,i*90+62)
  P.disc(b,...C,.04,0,3.9,'Paving','ffffff',40);P.disc(b,...C,.05,3.5,3.62,'Gilt','ffffff',48);P.star(b,...C,.056,2.2,{hi:'6ccab6',lo:'2f7f7a'})
  for(let i=0;i<8;i++){const a=TAU*i/8,p=on(...C,3.8,a),q=on(...C,3.8,a+TAU/8);b.at(...p,0,a*D,g=>{g.lathe([[.2,0],[.2,.2],[.12,.3],[.085,1.6],[.075,3.4],[.12,3.5],[.12,3.6],[0,3.7]],12,'Wood','e8c090',{crease:40});P.finial(g,0,0,3.6,.35);g.solid(0,0,0,.3,.3,3)});b.hoop([C[0],C[1],3.42],3.8,.05,[1,0,0],[0,1,0],'Brass','ffffff',64,8)
   for(let k=1;k<7;k++){const t=a+TAU/8*k/7,r=3.8,u=on(...C,r,t),l=.45+.75*Math.abs(sin(k*.9+i*1.7)),top=3.02;b.bar([...u,3.4],[...u,top],.008,.008,'Iron','3b4652');b.at(u[0],u[1],top-l,0,g=>g.lathe([[.028,0],[.032,.02],[.032,l]],8,k%3?'Gold':'Brass','ffffff'));if(k===4)P.crystal(b,u[0],u[1],top-l-.16,.075)}}
  b.hoop([C[0],C[1],3.75],1.9,.035,[1,0,0],[0,1,0],'Brass','ffffff',40,6);for(let i=0;i<4;i++){const a=TAU*i/4;b.bar([...on(...C,3.8,a),3.5],[C[0],C[1],4.15],.03,.03,'Brass','ffffff')}P.crystal(b,C[0],C[1],3.7,.26);b.light(C[0],C[1],3.4,{range:10,power:1.4,color:'8ff0e0'})
  return [[...C,5]]},
 faculty(b){const Q=FACULTY_POOL
  const z=pool(b,...Q,2.9);P.crystal(b,Q[0],Q[1],1.5,.3);b.hoop([Q[0],Q[1],1.5],.95,.045,[1,0,0],[0,.35,.94],'Gold','ffffff',40,8,-PI*.35,PI*1.35);b.at(...Q,0,0,g=>g.lathe([[.5,-.1],[.4,.3],[.2,.5],[.14,.72],[.3,.86],[0,.9]],20,'Trim',T.trim,{crease:40}));b.light(Q[0],Q[1],1.7,{range:9,power:1.6,color:'9fd4ff'})
  for(const s of [-1,1]){const x=Q[0]+s*7.2;for(const [p,q] of [[[x-2.6,-25.4],[x+2.6,-25.4]],[[x+2.6,-25.4],[x+2.6,-21.4]],[[x+2.6,-21.4],[x-2.6,-21.4]],[[x-2.6,-21.4],[x-2.6,-25.4]],[[x-2.1,-24.9],[x+2.1,-21.9]],[[x-2.1,-21.9],[x+2.1,-24.9]]])F.hedge(b,p,q,.42,.5,round(x+p[1]),{size:.28});for(const [u,v,t] of [[0,1.2,'d6c4ff'],[0,-1.2,'fff4e2'],[1.5,0,'b79cff'],[-1.5,0,'ffd8ec']])F.blooms(b,x+u,-23.4+v,0,.5,round(u*7+v*5+x)+50,t)}
  for(const x of [-5.4,1.4]){b.at(x,-23.4,0,0,g=>{P.pot(g,0,0,0,1.2,'f2e0ba');F.cypress(g,3,2.6);g.solid(0,0,0,.9,.9,2)})}
  // The moon gate: a round of stone that the walk goes through.
  b.at(15.6,-19.2,0,0,g=>{const n=44,r0=1.62,r1=2.14,c=1.42,f=.42,t0=-PI*.5+.62,t1=PI*1.5-.62,at=(r,a,x)=>[x,r*cos(a),c+r*sin(a)];for(let i=0;i<n;i++){const a=lerp(t0,t1,i/n),e=lerp(t0,t1,(i+1)/n),N=(a,s)=>[0,s*cos(a),s*sin(a)];for(const s of [-1,1]){const q=[at(r0,a,s*f),at(r1,a,s*f),at(r1,e,s*f),at(r0,e,s*f)];g.face(s>0?q:q.reverse(),'Trim',i%2?'fbeccb':'f1dcae')}
     g.face([at(r1,a,-f),at(r1,e,-f),at(r1,e,f),at(r1,a,f)],'Trim',T.trim,{normals:[N(a,1),N(e,1),N(e,1),N(a,1)]});g.face([at(r0,a,f),at(r0,e,f),at(r0,e,-f),at(r0,a,-f)],'Trim','ecd6ac',{normals:[N(a,-1),N(e,-1),N(e,-1),N(a,-1)]})}
   for(const s of [-1,1]){g.box(0,s*2.5,0,.95,1.5,1.0,'Ashlar','ffffff',{skip:'b',chamfer:.06});g.box(0,s*2.5,1.0,1.1,1.65,.16,'Trim',T.trim,{chamfer:.05});g.solid(0,s*2.45,0,.9,1.9,2.6);P.lamp(g,0,s*2.95,1.16,.2,{light:s>0,range:7})}g.at(0,0,0,90,h=>F.ivy(h,-1.7,-.46,3.0,1.6,1.5,7,{bloom:'e6dcff'}))})
  return [[...Q,11],[15.6,-19.2,3.5]]}
}
// What grows on each isle, the trees and the low things.
const plants={
 main:{trees:['leaf','leaf','olive','pink','lilac','lilac','cypress','cypress'],low:[['shrub',5],['bloom',4],['fern',2]],tints:['b88cf0','c9a2f5','ffa6cf','fff1d6','ff9cc4']},
 rowan:{trees:['rowan','rowan','rowan','leaf','olive','cypress'],low:[['shrub',4],['bloom',4],['fern',2]],tints:['ff8a50','ffeccb','ff6f4e','ff9f7a'],flowers:[0,0,3]},
 briar:{trees:['pink','pink','white','leaf','leaf','cypress'],low:[['shrub',3],['bloom',6],['fern',1]],tints:['ff7fa8','ffd0de','ea4a72','fff0e6'],flowers:[1,1,2]},
 wren:{trees:['willow','willow','lilac','lilac','leaf','olive'],low:[['shrub',3],['bloom',3],['fern',5]],tints:['b590ff','9fb2ff','dcc8ff'],flowers:[2,2,1]},
 lark:{trees:['white','white','leaf','leaf','olive','lilac'],low:[['shrub',3],['bloom',2],['fern',1]],tints:['ffb0c6','fff3b8','b4c4ff','ff9fc0'],flowers:[0,1,2,3]},
 faculty:{trees:['cypress','cypress','cypress','olive','olive','lilac'],low:[['shrub',5],['bloom',4],['fern',1]],tints:['d8c6ff','ffb3d2','b79cff'],flowers:[1,2]},
 frost:{trees:['fir'],low:[['fern',1]],tints:['ffffff'],flowers:[0]},
 swamp:{trees:['willow'],low:[['fern',6],['bloom',2],['shrub',1]],tints:['c9a0ff','9fe0d8','e9d4ff','8fb0ff'],flowers:[1,2]},
 forest:{trees:['leaf'],low:[['fern',7],['shrub',2],['bloom',1]],tints:['fff0d8','c9d8ff','e0c8ff'],flowers:[0,2]},
 meadow:{trees:['leaf'],low:[['bloom',5],['shrub',3],['fern',2]],tints:['ffe08a','ffb0c6','fff4e0','b8a0ff','ff9a6a'],flowers:[0,1,2,3]},
 volcano:{trees:['rowan'],low:[['bloom',4],['fern',1]],tints:['ff8a50','ffc27a','ff6f4e','ffd9a0'],flowers:[0]},
 beasts:{trees:['leaf','leaf','willow','olive','lilac','white','cypress'],low:[['shrub',4],['bloom',3],['fern',4]],tints:['9fb2ff','ffd9a0','dcc8ff','ffb0c6'],flowers:[0,1,2,3]},
 workshop:{trees:['olive','leaf','cypress'],low:[['shrub',5],['bloom',2],['fern',3]],tints:['fff1c4','b88cf0'],flowers:[0,3]}
}
gardens.faculty.pool=FACULTY_POOL
module.exports={gardens,plants,pool,lily,lotus,seat,arch}
