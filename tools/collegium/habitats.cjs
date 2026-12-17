// The great habitats: five isles far out, each a slice of the world about six hundred metres across. This file shapes their
// ground: an outline with bays and capes, a landform, and then rain that runs over it and carves it (drops that carry soil);
// level places for what is built, and trails that find their own way. And it says what lies on the ground and what grows.
// Units of the plan; a habitat's own middle is (0, 0), its grid has one height for each unit, over the sea at 0.
const {sin,cos,abs,max,min,floor,round,hypot,sqrt,atan2,PI,exp,pow}=Math,TAU=2*PI
const hash=(i,j,s)=>{let h=(i*374761393+j*668265263+s*1274126177)|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return (h>>>0)/4294967296}
const fade=t=>t*t*t*(t*(t*6-15)+10),lerp=(a,b,t)=>a+(b-a)*t,step=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
const noise=(x,y,s)=>{const i=floor(x),j=floor(y),u=fade(x-i),v=fade(y-j);return lerp(lerp(hash(i,j,s),hash(i+1,j,s),u),lerp(hash(i,j+1,s),hash(i+1,j+1,s),u),v)}
const fbm=(x,y,s,n=5)=>{let a=.5,r=0,k=0;for(let i=0;i<n;i++){r+=a*noise(x,y,s+i);k+=a;a*=.5;const X=.8*x-.6*y;y=(.6*x+.8*y)*2.03+3.7;x=X*2.03+7.1}return r/k}
// Sharp crests: each finer fold is strong only where the coarser one stands high.
const ridged=(x,y,s,n=6)=>{let a=.5,r=0,k=0,w=1;for(let i=0;i<n;i++){let v=1-abs(2*noise(x,y,s+i)-1);v*=v*w;w=max(0,min(1,v*2));r+=a*v;k+=a;a*=.5;const X=.8*x-.6*y;y=(.6*x+.8*y)*2.07+1.7;x=X*2.07+5.3}return r/k}
const BANK=13 // how far in from its shore the marsh's bank stands
const MERE=1.4 // how high the marsh's own water stands over the sea
const M=230,N=2*M+1 // half of a habitat's grid, and its side
// How far inside the shore a place lies: an outline that wanders, with capes and bays.
const shore=(x,y,R,s,wild=.22)=>{const a=atan2(y,x),r=hypot(x,y),c=cos(a),q=sin(a);return R*(1+wild*2*(fbm(c*1.3+5,q*1.3+5,s,3)-.5)+.10*(fbm(c*4+9,q*4+9,s+7,3)-.5)*2)-r}
const LAND={
 // A great cone, its rim broken on the south-west, where the lava leaves it; a younger cone on its flank.
 volcano:{R:196,f(x,y){const d=shore(x,y,196,11),X=x-14,Y=y-18,r=hypot(X,Y),a=atan2(Y,X),H=118,C=27,warp=14*(fbm(x/40,y/40,21,4)-.5),q=r+warp
  let z=q<C?H:H*pow(max(0,1-(q-C)/150),1.9);z+=9*(ridged(a*3+20,r/90,31,4)-.4)*step(C,C+30,q)*step(185,90,q)
  const open=exp(-pow((((a+2.45+3*PI)%TAU)-PI)/.34,2));if(q<C+8)z=min(z,lerp(H-26*open,74,step(C+1,C*.45,q)))
  const k=hypot(x+78,y-70);z=max(z,k<8?26-5*step(8,2,k):26*pow(max(0,1-(k-8)/44),1.5))
  z+=3.2+5*(fbm(x/30,y/30,41,5)-.5);return {z,d,cliff:5}}},
 // A range with one high peak, arms that come down from it, a valley that the ice has made, and a lake at its foot.
 snow:{R:204,f(x,y){const d=shore(x,y,204,51),X=x-12,Y=y-34,r=hypot(X,Y*1.1),m=ridged(x/120+3.2,y/120+1.4,61,7),w=26*(fbm(x/60,y/60,71,4)-.5)
  let z=175*pow(max(0,1-(r+w)/176),1.75)*(.62+.62*m)+46*m*step(190,70,r)*step(0,60,d)
  const v=abs(x+30+.35*(y+40)+18*sin(y/46)+26*(fbm(x/34,y/34,83,4)-.5)),u=step(30,8,v)*step(60,-30,y)*step(-178,-120,y);z=lerp(z,min(z,5+max(0,(y+120))*.12),u*.9)
  z+=3+4*(fbm(x/26,y/26,81,5)-.5);return {z,d,cliff:9}}},
 // Old hills under the trees: folds, hollows, a ravine with a stream, a rock that looks over it all.
 forest:{R:206,f(x,y){const d=shore(x,y,206,91,.26),h=fbm(x/85+2,y/85+8,101,5),q=abs(y-24*sin(x/52)-10*sin(x/21)-8)
  let z=4+34*pow(h,1.7)*1.5+5*(ridged(x/45,y/45,111,4)-.5);z+=24*exp(-pow(hypot(x-58,y-70)/34,2));z-=min(z-.8,(9+7*h)*step(17,3,q));return {z,d,cliff:6}}},
 // Flat land that the sea has half left: ponds, creeks between them, low islands with trees, one long bank that stays dry.
 marsh:{R:208,f(x,y){const d=shore(x,y,208,121,.28),h=fbm(x/46+4,y/46,131,4),c=abs(2*fbm(x/80+1,y/80+9,141,4)-1)
  let z=lerp(-1.1,1.7,step(.49,.60,h));z=min(z,lerp(-1.4,6,step(.04,.17,c)));const b=abs(y-30*sin(x/70)-6);z=max(z,lerp(-3,1.3,step(17,6,b)));z+=.35*(fbm(x/7,y/7,151,3)-.5)+7*exp(-pow(hypot(x+70,y-88)/30,2));z=lerp(1.0,z,step(8,26,d))
  return {z:MERE+z,d,cliff:.8}}},
 // Open downs: long rounded hills, a lake, cliffs over the sea in the north for what flies.
 meadow:{R:212,f(x,y){const d=shore(x,y,212,161,.2),h=fbm(x/110+6,y/110+2,171,3)
  let z=3+30*pow(h,1.5)*1.6+26*step(30,170,y)*(.6+.8*fbm(x/60,y/60,181,3));const A=Math.atan2(y+52,(x+50)/1.5),l=hypot((x+50)/1.5,y+52)*(1+.20*sin(3*A+1.1)+.11*sin(5*A+.4)+.05*sin(9*A));z=lerp(z,min(z,5+.06*l),step(74,30,l))-3*step(30,18,l);z+=1.1*(fbm(x/15,y/15,191,3)-.5);return {z,d,cliff:lerp(3,26,step(40,150,y))}}}
}
// Rain: each drop runs down the steepest way, takes soil where it is fast and leaves it where it slows.
function rain(h,drops,seed,o={},soft=null){
 let q=seed*7919+1;const rnd=()=>{q=Math.imul(q^(q>>>15),1|q);q^=q+Math.imul(q^(q>>>7),61|q);return ((q^(q>>>14))>>>0)/4294967296}
 const inertia=.06,cap=o.cap||5,take=o.take||.32,leave=.28,dry=.018,g=4,rad=2,brush=[];let sum=0;for(let i=-rad;i<=rad;i++)for(let j=-rad;j<=rad;j++){const w=max(0,rad+.5-hypot(i,j));if(w>0){brush.push([i,j,w]);sum+=w}}for(const b of brush)b[2]/=sum
 const at=(x,y)=>{const i=floor(x),j=floor(y),u=x-i,v=y-j,k=j*N+i,a=h[k],b=h[k+1],c=h[k+N],d=h[k+N+1];return [(a*(1-u)+b*u)*(1-v)+(c*(1-u)+d*u)*v,(b-a)*(1-v)+(d-c)*v,(c-a)*(1-u)+(d-b)*u]}
 for(let n=0;n<drops;n++){let x=3+rnd()*(N-7),y=3+rnd()*(N-7),dx=0,dy=0,sp=1,wa=1,s=0;if(h[floor(y)*N+floor(x)]<.5)continue
  for(let t=0;t<90;t++){const i=floor(x),j=floor(y),u=x-i,v=y-j,[z,gx,gy]=at(x,y);dx=dx*inertia-gx*(1-inertia);dy=dy*inertia-gy*(1-inertia);const l=hypot(dx,dy);if(l<1e-6)break;dx/=l;dy/=l;const X=x+dx,Y=y+dy;if(X<3||Y<3||X>N-4||Y>N-4)break
   const D=at(X,Y)[0]-z,c=max(-D*sp*wa*cap,.01);if(z<-.2){break}
   if(s>c||D>0){const e=D>0?min(D,s):(s-c)*leave;s-=e;const k=j*N+i;h[k]+=e*(1-u)*(1-v);h[k+1]+=e*u*(1-v);h[k+N]+=e*(1-u)*v;h[k+N+1]+=e*u*v}
   else{const e=min((c-s)*take,-D);const f=soft?soft[j*N+i]:1;for(const [a,b,w] of brush)h[(j+b)*N+i+a]-=e*w*f;s+=e*f}
   sp=sqrt(max(0,sp*sp-D*g));wa*=1-dry;x=X;y=Y}}
}
// Loose ground slides where it is steeper than it can lie.
function slide(h,steep,times){for(let t=0;t<times;t++)for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const k=j*N+i;for(const o of [1,N,-1,-N]){const d=h[k]-h[k+o];if(d>steep){const m=(d-steep)*.25;h[k]-=m;h[k+o]+=m}}}}
const WORK={volcano:{drops:150000,steep:1.15,take:.22},snow:{drops:240000,steep:1.7,take:.34},forest:{drops:90000,steep:1.1,take:.2},marsh:{drops:0,steep:.7},meadow:{drops:50000,steep:.9,take:.12}}
function shape(name){
 const L=LAND[name],w=WORK[name],h=new Float32Array(N*N),D=new Float32Array(N*N)
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=i-M,y=j-M,p=L.f(x,y),k=j*N+i;D[k]=p.d;const c=p.cliff*(.55+.9*fbm(x/30,y/30,201,3)),up=c*step(0,2.2+c*.35,p.d)+max(0,p.z-c)*step(-2,26+p.z*.35,p.d);h[k]=p.d>0?min(p.z,up)+.15:max(-12,p.d*.42-.4)}
 if(w.drops){const soft=D.map(d=>.06+.94*step(6,60,d));rain(h,w.drops,5,w,soft)};slide(h,w.steep,14)
 // The bank that holds the marsh's water in: it goes all the way round, and what lies outside it is the sea's.
 if(name==='marsh')for(let k=0;k<h.length;k++)if(D[k]>BANK-9&&D[k]<BANK+9)h[k]=max(h[k],MERE+.42+.3*fbm((k%N)/9,floor(k/N)/9,641,2)-.16*abs(D[k]-BANK))
 return {name,N,M,h,D}
}
// A trail: the way from one place to another that costs a walker least, over ground no steeper than it must be; so it winds
// where the hill is steep. Then the ground along it is made even, and what was too steep beside it is cut back.
function trail(s,from,to,o={}){
 const {h}=s,G=2,n=floor(N/G),id=(i,j)=>j*n+i,cost=new Float32Array(n*n).fill(1e9),prev=new Int32Array(n*n).fill(-1),Z=(i,j)=>h[j*G*N+i*G],grade=o.grade||.24
 const nodes=[],push=(k,c)=>{let i=nodes.push([c,k])-1;while(i>0){const p=(i-1)>>1;if(nodes[p][0]<=nodes[i][0])break;[nodes[p],nodes[i]]=[nodes[i],nodes[p]];i=p}},pop=()=>{const t=nodes[0],e=nodes.pop();if(nodes.length){nodes[0]=e;let i=0;for(;;){let a=2*i+1;if(a>=nodes.length)break;if(a+1<nodes.length&&nodes[a+1][0]<nodes[a][0])a++;if(nodes[i][0]<=nodes[a][0])break;[nodes[a],nodes[i]]=[nodes[i],nodes[a]];i=a}}return t}
 const at=p=>[round((p[0]+M)/G),round((p[1]+M)/G)],[a,b]=at(from),[c,d]=at(to);cost[id(a,b)]=0;push(id(a,b),0)
 const moves=[];const gcd=(a,b)=>b?gcd(b,a%b):a;for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++)if((i||j)&&gcd(abs(i),abs(j))===1)moves.push([i,j,hypot(i,j)*G])
 while(nodes.length){const [q,k]=pop();if(q>cost[k])continue;const i=k%n,j=floor(k/n);if(i===c&&j===d)break
  for(const [e,f,l] of moves){const I=i+e,J=j+f;if(I<2||J<2||I>n-3||J>n-3)continue;const z=Z(I,J);if(z<(o.low??1.2)&&!(I===c&&J===d))continue;const g=abs(z-Z(i,j))/l,v=q+l*(1+(g>grade?90*(g-grade)+1.5:g*3)+.5*noise(I/9,J/9,301));const K=id(I,J);if(v<cost[K]){cost[K]=v;prev[K]=k;push(K,v)}}}
 let k=id(c,d);if(prev[k]<0)return null;let p=[];while(k>=0){p.push([(k%n)*G-M,floor(k/n)*G-M]);k=prev[k]}p.reverse()
 for(let t=0;t<6;t++)p=p.map((q,i)=>i===0||i===p.length-1?q:[0,1].map(m=>(p[i-1][m]+2*q[m]+p[i+1][m])/4))
 let z=p.map(q=>height(s,...q));for(let t=0;t<60;t++)z=z.map((v,i)=>i===0||i===z.length-1?v:(z[i-1]+2*v+z[i+1])/4)
 const most=o.most||.42,run=i=>hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);for(let t=0;t<400;t++){let moved=0;for(let i=1;i<z.length;i++){const l=run(i)*most,d=z[i]-z[i-1];if(abs(d)>l+1e-3){const e=(abs(d)-l)/2*Math.sign(d);if(i-1>0)z[i-1]+=e;if(i<z.length-1)z[i]-=e;moved=1}}if(!moved)break}
 const line=p.map((q,i)=>[...q,z[i]]),w=o.w||2.2;s.trails??=[];s.trails.push({p:line,w})
 // Cut: level over its width, then back to the hill over some metres.
 const best=new Map();for(let i=0;i<line.length-1;i++){const A=line[i],B=line[i+1],R=w+7,x0=floor(min(A[0],B[0])-R),x1=ceil(max(A[0],B[0])+R),y0=floor(min(A[1],B[1])-R),y1=ceil(max(A[1],B[1])+R),l=(B[0]-A[0])**2+(B[1]-A[1])**2||1
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){if(abs(x)>=M||abs(y)>=M)continue;const t=max(0,min(1,((x-A[0])*(B[0]-A[0])+(y-A[1])*(B[1]-A[1]))/l)),e=hypot(x-A[0]-t*(B[0]-A[0]),y-A[1]-t*(B[1]-A[1]));const K=(y+M)*N+x+M,u=best.get(K);if(!u||e<u[0])best.set(K,[e,A[2]+t*(B[2]-A[2])])}}
 for(const [K,[e,v]] of best)if(!s.brook||along(s.brook,K%N-M,floor(K/N)-M).d>3.4)h[K]=lerp(v,h[K],step(w*.6,w+6,e));return line
}
const ceil=Math.ceil,height=(s,x,y)=>{const X=x+M,Y=y+M,i=max(0,min(N-2,floor(X))),j=max(0,min(N-2,floor(Y))),u=max(0,min(1,X-i)),v=max(0,min(1,Y-j)),h=s.h,k=j*N+i;return (h[k]*(1-u)+h[k+1]*u)*(1-v)+(h[k+N]*(1-u)+h[k+N+1]*u)*v}
const inside=(s,x,y)=>height({h:s.D},x,y)
// How far a place is from a line, and how far along it the nearest place lies, in units.
const along=(p,x,y)=>{let d=1e9,t=0,run=0;for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1],X=b[0]-a[0],Y=b[1]-a[1],l=hypot(X,Y)||1e-6,u=max(0,min(1,((x-a[0])*X+(y-a[1])*Y)/(l*l))),e=hypot(x-a[0]-u*X,y-a[1]-u*Y);if(e<d){d=e;t=run+u*l}run+=l}return {d,t}}
// Ground about a place is made level, and goes over into the hill.
function level(s,[x,y,r,z]){
 const all=[];for(let j=-r;j<=r;j+=1)for(let i=-r;i<=r;i+=1)if(hypot(i,j)<r)all.push(height(s,x+i,y+j));all.sort((a,b)=>a-b);z??=all[floor(all.length*(r>20?.22:.42))];const R=r*1.45+9
 for(let j=floor(y-R);j<=y+R;j++)for(let i=floor(x-R);i<=x+R;i++){if(abs(i)>=M||abs(j)>=M)continue;const k=(j+M)*N+i+M,d=hypot(i-x,j-y)*(1-.34*(fbm(i/(r*.9)+3,j/(r*.9),521,3)-.5));s.h[k]=lerp(z,s.h[k],step(r,R,d))}return z
}
// A line that wanders a little about the places it is given, until it is in the sea.
function wind(p,s){const q=[];for(let i=0;i<p.length-1;i++)for(let t=0;t<1;t+=.125){const u=[0,1].map(k=>{const a=p[max(0,i-1)][k],b=p[i][k],c=p[i+1][k],d=p[min(p.length-1,i+2)][k];return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t)}),w=9*min(1,i+t);q.push([u[0]+w*(noise(u[0]/17,u[1]/17,511)-.5),u[1]+w*(noise(u[0]/17,u[1]/17,512)-.5)])}const e=q.findIndex(v=>inside(s,...v)<-5);return e>0?q.slice(0,e+1):q}
// The bed of what runs: its top falls all the way, banks on both sides.
function bed(s,p,w,deep,bank=5,top=1e9){
 const z=p.map(q=>height(s,...q));z[0]=min(z[0],top);for(let i=1;i<z.length;i++)z[i]=min(z[i],z[i-1]-.02);const line=p.map((q,i)=>[...q,z[i]-.35])
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=i-M,y=j-M,{d,t}=along(line,x,y);if(d>w+bank)continue;let run=0,v=line.at(-1)[2];for(let k=1;k<line.length;k++){const l=hypot(line[k][0]-line[k-1][0],line[k][1]-line[k-1][1]);if(t<=run+l){v=lerp(line[k-1][2],line[k][2],(t-run)/l);break}run+=l}const K=j*N+i;s.h[K]=d<w?v-deep*(1-(d/w)**2)**.5:lerp(v+.5,s.h[K],step(w,w+bank,d))}
 return line
}
// What each has. `places`: [x, y, radius of level ground, height]; `ways`: what the trails join, from the station on.
const HABITATS={
 meadow:{angle:8,places:{station:[-176,-44,12],oak:[30,-64,15],byre:[60,-128,15],spring:[-64,34,10],green:[118,-28,15],hill:[104,66,13],ruin:[-6,146,11],lake:[-50,-52,0]},
  ways:[['station','spring'],['spring','oak'],['oak','byre'],['oak','green'],['green','hill'],['hill','ruin'],['spring','ruin']]},
 volcano:{angle:51,places:{station:[14,-168,12],caves:[92,-112,15],perch:[148,-8,11],rim:[45,30,4],spring:[-86,122,10],young:[-78,70,0]},
  ways:[['station','caves'],['caves','perch'],['perch','rim'],['perch',[110,96]],[[110,96],[6,160]],[[6,160],'spring']]},
 forest:{angle:94,places:{station:[4,-166,12],glade:[-20,-62,11],hollow:[-122,44,12],den:[-30,132,10],look:[58,71,6],log:[112,-52,9],ring:[130,48,12]},
  ways:[['station','glade'],['glade','hollow'],['hollow','den'],['den','look'],['glade','look'],['glade','log'],['log','ring'],['ring','look']]},
 snow:{angle:137,places:{station:[128,-118,12],frozen:[-38,-92,30],icearch:[52,-78,10],icecave:[-30,-12,11],frostnest:[118,44,10],shoulder:[66,78,6]},
  ways:[['station','icearch'],['icearch','frozen'],['frozen','icecave'],['icearch','frostnest'],['frostnest','shoulder']]},
 marsh:{angle:180,places:{station:[168,-62,12,2.1],hut:[34,58,0],grove:[-70,88,10],west:[-128,-58,9,2.0],south:[40,-104,9,2.0],bank:[60,-2,6,2.2]},
  ways:[['station','bank'],['bank','hut'],['hut','grove'],['bank','south'],['grove','west'],['south','west'],['bank','west']]}
}
const FAR=750
for(const k in HABITATS){const s=HABITATS[k];s.name=k;s.at=[round(FAR*cos(s.angle*PI/180)),round(FAR*sin(s.angle*PI/180))];s.box=[s.at[0]-M,s.at[1]-M,s.at[0]+M,s.at[1]+M]}
let made=null
// The five of them, shaped once.
function all(){
 if(made)return made;made={}
 for(const k in HABITATS){const d=HABITATS[k],s=shape(k),place=q=>typeof q==='string'?d.places[q].slice(0,2):q;Object.assign(s,d);s.trails=[]
  if(k==='volcano'){s.crater={x:14,y:18,r:27,z:74.5};s.lava=bed(s,wind([[6,11],[-10,-4],[-34,-30],[-60,-58],[-76,-92],[-104,-120],[-124,-156],[-142,-186]],s),5.4,2.2,13,74.2)}
  if(k==='forest')s.brook=bed(s,Array.from({length:52},(_,i)=>{const x=-86+i*6;return [x,24*sin(x/52)+10*sin(x/21)+8]}).filter(q=>inside(s,...q)>-8),2.4,.55,5)
  for(const n in d.places)if(d.places[n][2])d.places[n][3]=level(s,d.places[n])
  for(const [a,b] of d.ways){const l=trail(s,place(a),place(b),k==='marsh'?{low:-9,w:2}:{w:k==='forest'?1.9:2.3,low:k==='snow'?.6:1.2});if(!l)throw Error('no way in '+k+' from '+a+' to '+b)}
  // What was made level stays so where a trail comes in.
  for(const n in d.places)if(d.places[n][2])level(s,d.places[n].map((v,i)=>i===2?v*.8:v))
  made[k]=s}
 return made
}
// What is too fine for the grid that the land was shaped on: ledges and broken rock where it is steep, and a little unrest
// in the open. Nothing of it on a trail, a level place, or in a bed.
const worn=(s,x,y)=>{
 s.worn??=new Float32Array(N*N).fill(-1);const i=max(0,min(N-1,round(x+M))),j=max(0,min(N-1,round(y+M))),k=j*N+i;if(s.worn[k]>=0)return s.worn[k]
 let w=step(1,4.5,way(s,i-M,j-M))*step(1,7,inside(s,i-M,j-M));for(const l of [s.lava,s.brook])if(l&&w)w*=step(7,12,along(l,i-M,j-M).d)
 if(w)for(const n in s.places){const [a,b,q]=s.places[n];if(q)w*=step(q,q+4,hypot(i-M-a,j-M-b))}if(s.crater)w*=step(s.crater.r-3,s.crater.r+5,hypot(i-M-s.crater.x,j-M-s.crater.y))
 return s.worn[k]=Math.fround(w)} // as the grid keeps it: the same from the first time on
const PEAK={snow:[12,34,5.4,.35],volcano:[14,18,4.4,.7]}
const LEDGE={snow:3.4,volcano:4.6,forest:2.4,meadow:2.2,marsh:2}
function fine(s,x,y){
 const z=height(s,x,y),w=worn(s,x,y);if(w<.01)return z
 const g=hypot(height(s,x+1,y)-height(s,x-1,y),height(s,x,y+1)-height(s,x,y-1))/2,k=w*step(.45,1.05,g),open=w*.5*(fbm(x/6.5,y/6.5,431,3)-.5)
 if(k<.01)return z+open
 const p=LEDGE[s.name],hill=PEAK[s.name],tall=min(hill?1.9:3.2,max(1,.35+1.25*g)),u=z/p+1.3*fbm(x/21,y/21,433,3)+.25*fbm(x/4,y/4,435,2),f=u-floor(u),a=s.name==='volcano'?.22:hill?.30:.62
 const ledge=a*p*((f<.62?f*.32:.1984+(f-.62)*2.1095)-f),small=.8*(fbm(x/2.3,y/2.3,439,3)-.5)*(hill?.55:1);if(!hill)return z+open+k*tall*(ledge+2.0*(ridged(x/10,y/10,437,4)-.5)+small)
 // On a mountain the ribs and the gullies run down from its peak, coarse ones and fine ones between them.
 const X=x-hill[0],Y=y-hill[1],r=hypot(X,Y),t=atan2(Y,X)+.22*(fbm(x/26,y/26,441,3)-.5)+.05*(fbm(x/7,y/7,445,2)-.5),ring=(n,seed)=>{const q=[r/(5200/n/n+26)+seed];const c=cos(t)*n/2.2,e=sin(t)*n/2.2;return ridged(c+seed,e+q[0],seed,3)}
 return z+open+k*tall*(ledge+hill[2]*(ring(13,447)-.45)+hill[2]*.62*step(26,60,r)*(ring(29,449)-.45)+hill[3]*(ridged(x/10,y/10,437,4)-.5)+small)
}
// The height over the sea at a place of the plan, or nothing where no habitat is near; and how far inside its shore.
function ground(x,y){for(const k in HABITATS){const b=HABITATS[k].box;if(x<=b[0]+1||x>=b[2]-1||y<=b[1]+1||y>=b[3]-1)continue;const s=all()[k];return {s,z:fine(s,x-s.at[0],y-s.at[1]),d:inside(s,x-s.at[0],y-s.at[1])}}return null}
const steep=(s,x,y)=>hypot(fine(s,x+.7,y)-fine(s,x-.7,y),fine(s,x,y+.7)-fine(s,x,y-.7))/1.4
const way=(s,x,y)=>{let d=1e9;for(const r of s.trails){const b=r.box??=[0,1,2,3].map(i=>(i<2?min:max)(...r.p.map(q=>q[i%2])));if(x<b[0]-20||x>b[2]+20||y<b[1]-20||y>b[3]+20)continue;d=min(d,along(r.p,x,y).d-r.w/2)}return d}
// What lies there: how much of it carries no grass (0 to 1), and its own colour, linear, with how much of it shows.
const mix=(p,q,t)=>p.map((v,i)=>lerp(v,q[i],t))
function skin(s,x,y){
 const z=fine(s,x,y),d=inside(s,x,y),g=steep(s,x,y),n=fbm(x/13,y/13,401,4),m=fbm(x/3.1,y/3.1,405,3),trod=1-step(-.35,.45,way(s,x,y)+.5*(m-.5));if(d<-6)return {bare:0,c:[0,0,0,0]}
 const shore=step(-4,2,d)
 if(s.name==='volcano'){
  const dx=x-14,dy=y-18,r=hypot(dx,dy),flow=fbm(Math.atan2(dy,dx)*7,r/60,411,4),hot=1-step(6,11,along(s.lava,x,y).d),green=step(.50,.62,n+.10*(1-step(0,26,z))-.12)*(1-step(18,34,z))*(1-step(.55,.8,g))*(1-trod)*(1-hot)
  let c=mix([0,0,0],[.050,.036,.034],step(.35,.65,flow*.6+m*.4));c=mix(c,[.23,.070,.030],step(.54,.70,n)*.6*step(8,40,z));c=mix(c,[.42,.34,.07],step(.60,.74,m)*(1-step(0,11,abs(r-30)))*.8);c=mix(c,[.014,.011,.012],hot*.8);c=mix(c,[.115,.092,.084],trod*.7);c=mix(c,[.105,.112,.032],green)
  const face=step(.95,1.3,g)*(1-hot);return {bare:(1-green)*(1-face),c:[...c.map(v=>v*(.55+.9*m)),lerp(lerp(.86,.70,face),.62,green)*shore]}}
 if(s.name==='snow'){const wide=hypot(height(s,x+3,y)-height(s,x-3,y),height(s,x,y+3)-height(s,x,y-3))/6,rock=step(1.15,1.65,.55*g+.45*wide+.35*(m-.5)-.25*step(60,150,z)),old=step(.5,.7,n);let c=mix([.80,.86,.95],[.70,.80,.95],old);c=mix(c,mix([.030,.046,.088],[.11,.135,.20],m),rock);c=mix(c,[.60,.66,.76],trod*.5);return {bare:1-rock*step(.95,1.3,g),c:[...c,lerp(.96,.66,rock)*step(-1.5,2.5,d+2*(m-.5))]}}
 if(s.name==='forest'){const litter=step(.36,.66,n*.7+m*.3)*(1-step(.8,1.1,g));const leaf=mix([.30,.155,.052],[.20,.135,.045],step(.35,.65,m));return {bare:max(trod,litter*.85),c:[...mix(mix([.105,.135,.030],leaf,step(.05,.45,litter)),[.19,.125,.066],trod),max(.50*step(.05,.5,litter)+.22,trod*.72)*shore]}}
 if(s.name==='marsh'){const wet=1-step(MERE-.35,MERE+.55,z),drown=1-step(MERE-.5,MERE-.1,z);return {bare:max(drown,trod*.6),c:[...mix(mix([.085,.098,.030],[.20,.165,.060],step(.5,.68,n)),[.030,.030,.016],wet),lerp(.55,.9,wet)*shore]}}
 // (The bed of the lake, under its water: silt, and no grass.)
 const bed=hypot(x+50,y+52)<62?1-step(height(s,-50,-52)+1.75,height(s,-50,-52)+2.25,z):0;if(bed>0)return {bare:max(trod,bed),c:[...mix([.12,.17,.035],[.135,.13,.075],bed),lerp(.2,.8,bed)*shore]}
 const chalk=step(.85,1.25,g),gold=step(.50,.70,n);return {bare:max(trod,chalk),c:[...mix(mix([.12,.17,.035],[.30,.27,.075],gold),[.78,.74,.62],chalk),max(chalk*.9,.45*gold+.1)*shore]}
}
// Open ground for a herd: the most level rounds of `r`, dry, away from each other and from what stands there.
const HERDS={meadow:[22,5],forest:[15,3],volcano:[19,4],snow:[19,4],marsh:[12,2]}
function pastures(s){
 if(s.pastures)return s.pastures;const [r,n]=HERDS[s.name],all=[]
 for(let y=-M+30;y<M-30;y+=7)for(let x=-M+30;x<M-30;x+=7){if(inside(s,x,y)<r+12||height(s,x,y)<(s.name==='marsh'?MERE+.5:3))continue;let most=0,low=1e9;for(let i=0;i<24;i++){const a=i*2.4,q=r*Math.sqrt((i+.5)/24),u=x+q*cos(a),v=y+q*sin(a);most=max(most,hypot(height(s,u+2,v)-height(s,u-2,v),height(s,u,v+2)-height(s,u,v-2))/4);low=min(low,height(s,u,v))}
  if(low<(s.name==='marsh'?MERE+.1:2.5)||Object.entries(s.places).some(([k,[a,b,q]])=>hypot(x-a,y-b)<r+(q||30)+3)||(s.lava&&along(s.lava,x,y).d<r+12)||(s.brook&&along(s.brook,x,y).d<r+5))continue
  all.push([x,y,r,most+.0008*hypot(x-s.places.station[0],y-s.places.station[1])])}
 all.sort((a,b)=>a[3]-b[3]);const out=[];for(const p of all)if(out.length<n&&out.every(q=>hypot(p[0]-q[0],p[1]-q[1])>2.6*r))out.push(p);return s.pastures=out.map(p=>p.slice(0,4))}
module.exports={HABITATS,pastures,all,ground,height:fine,base:height,inside,steep,way,skin,along,trail,shape,LAND,M,N,MERE,BANK,noise,fbm,ridged,step,lerp,hash}
if(require.main===module){const fs=require('fs');const t=Date.now(),a=all();for(const k in a){const s=a[k];let top=0,land=0;for(const v of s.h){top=max(top,v);if(v>0)land++}let g=0;for(const r of s.trails)for(let i=1;i<r.p.length;i++)g=max(g,abs(r.p[i][2]-r.p[i-1][2])/max(.1,hypot(r.p[i][0]-r.p[i-1][0],r.p[i][1]-r.p[i-1][1])));console.log(k,s.at,'top',(top*1.5).toFixed(0),'m; land',(land*2.25/1e4).toFixed(0),'ha; trails',(s.trails.reduce((n,r)=>n+r.p.reduce((l,q,i)=>i?l+hypot(q[0]-r.p[i-1][0],q[1]-r.p[i-1][1]):0,0),0)*1.5).toFixed(0),'m, steepest',(atan2(g,1)*57.3).toFixed(0))
  fs.writeFileSync(__dirname+'/'+k+'.f32',Buffer.from(s.h.buffer));fs.writeFileSync(__dirname+'/'+k+'.json',JSON.stringify({trails:s.trails,places:s.places,lava:s.lava,brook:s.brook}));const c=new Float32Array(N*N*4);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const q=skin(s,i-M,j-M);c.set(q.c,(j*N+i)*4)}fs.writeFileSync(__dirname+'/'+k+'.rgba',Buffer.from(c.buffer))}console.log(Date.now()-t,'ms')}
