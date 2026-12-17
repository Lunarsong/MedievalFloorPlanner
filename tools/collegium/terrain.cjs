// The island: flat grounds with blocky cliffs, rocks in the sea, walks, stairs and the causeway.
const P=require('./parts.cjs'),F=require('./flora.cjs'),{theme:T}=require('./materials.cjs')
const {random,hash,add,sub,mul,unit,cross,lerp,PI,TAU}=require('./core.cjs')
const {sin,cos,abs,max,min,hypot,round,floor,ceil,atan2}=Math
// Chaikin's corner cutting: a hand drawn outline becomes a shore.
const soften=(p,n=2)=>{for(let k=0;k<n;k++)p=p.flatMap((a,i)=>{const b=p[(i+1)%p.length];return [[lerp(a[0],b[0],.25),lerp(a[1],b[1],.25)],[lerp(a[0],b[0],.75),lerp(a[1],b[1],.75)]]});return p}
const area=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1]},0)/2
const inside=(p,x,y)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c}
const away=(p,x,y)=>{let d=1e9;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],X=b[0]-a[0],Y=b[1]-a[1],t=max(0,min(1,((x-a[0])*X+(y-a[1])*Y)/(X*X+Y*Y||1)));d=min(d,hypot(x-a[0]-t*X,y-a[1]-t*Y))}return d}
function ears(p){
 const id=p.map((_,i)=>i),out=[],c=(a,b,d)=>(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0])
 let guard=0
 while(id.length>3&&guard++<9999){
  let done=false
  for(let i=0;i<id.length;i++){
   const [a,b,d]=[id[(i+id.length-1)%id.length],id[i],id[(i+1)%id.length]],A=p[a],B=p[b],D=p[d]
   if(c(A,B,D)<=1e-9)continue
   if(id.some(k=>k!==a&&k!==b&&k!==d&&c(A,B,p[k])>=-1e-9&&c(B,D,p[k])>=-1e-9&&c(D,A,p[k])>=-1e-9))continue
   out.push([a,b,d]);id.splice(i,1);done=true;break
  }
  if(!done)break
 }
 out.push(id.slice(0,3));return out
}
// A flat field of any outline. Counterclockwise from above.
function field(b,p,z,mat,tint){if(area(p)<0)p=p.slice().reverse();for(const t of ears(p))b.face(t.map(i=>[p[i][0],p[i][1],z]),mat,tint)}
// One hewn block: a box whose corners are cut off and moved about.
function rock(b,x,y,z,w,d,h,yaw,seed,o={}){
 const go=random(seed),c=.16+.12*go(),t=o.tint||F.tone(['fffaf0','f3ecdf','e6dfd2','fff6e4','dcdcd8'][floor(go()*5)],.86+.26*go()),v={}
 const J=(i,j,k,ax)=>{
  const key=[i,j,k,ax].join();if(v[key])return v[key]
  const q=[i,j,k].map((s,n)=>s*(n===ax?1:1-c*(1+.5*(go()-.5)))+.16*(go()-.5));if(k>0&&ax!==2)q[2]-=.03;return v[key]=[q[0]*w/2,q[1]*d/2,q[2]*h/2]
 }
 const green=o.green
 b.at(x,y,z,yaw,g=>{
  const f=(p,m,tt)=>{const a=p[0],n=cross(sub(p[1],a),sub(p[2],a));const mid=p.reduce((s,q)=>add(s,q),[0,0,0]);g.face(n[0]*mid[0]+n[1]*mid[1]+n[2]*mid[2]<0?p.slice().reverse():p,m||'Rock',tt||t)}
  const S=[-1,1]
  for(const s of S){
   f([J(s,-1,-1,0),J(s,1,-1,0),J(s,1,1,0),J(s,-1,1,0)]);f([J(-1,s,-1,1),J(1,s,-1,1),J(1,s,1,1),J(-1,s,1,1)])
   if(s>0)f([J(-1,-1,1,2),J(1,-1,1,2),J(1,1,1,2),J(-1,1,1,2)],green?'Grass':null,green?'ffffff':null)
   for(const r of S){
    f([J(s,r,-1,0),J(s,r,1,0),J(s,r,1,1),J(s,r,-1,1)])
    if(r>0)f([J(s,-1,r,0),J(s,1,r,0),J(s,1,r,2),J(s,-1,r,2)]);if(r>0)f([J(-1,s,r,1),J(1,s,r,1),J(1,s,r,2),J(-1,s,r,2)])
    f([J(s,r,1,0),J(s,r,1,1),J(s,r,1,2)])
   }
  }
 })
}
// Cliffs along an outline (counterclockwise): courses of blocks that step out as they go down.
function cliff(b,p,top,foot,seed,o={}){
 const {wide=3.6,out=1.7,open=()=>false,ivy=.35,course=2.5}=o
 if(area(p)<0)p=p.slice().reverse()
 const go=random(seed),L=[0];for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length];L.push(L[i]+hypot(c[0]-a[0],c[1]-a[1]))}
 const all=L.at(-1),at=s=>{s=((s%all)+all)%all;let i=L.findIndex(x=>x>s)-1;if(i<0)i=0;const a=p[i],c=p[(i+1)%p.length],t=(s-L[i])/(L[i+1]-L[i]||1),n=unit([c[1]-a[1],a[0]-c[0],0]);return {x:lerp(a[0],c[0],t),y:lerp(a[1],c[1],t),n,yaw:Math.atan2(c[1]-a[1],c[0]-a[0])*180/PI}}
 for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length];b.face([[a[0],a[1],foot],[c[0],c[1],foot],[c[0],c[1],top-.02],[a[0],a[1],top-.02]],'Rock','a89a7c')}
 const rows=max(1,round((top-foot)/course)),h=(top-foot)/rows
 for(let r=0;r<rows;r++){
  const n=round(all/(wide*(1+.12*r)))
  for(let i=0;i<n;i++){
   const s=(i+.5*(r&1)+.3*(go()-.5))*all/n,q=at(s);if(open(q.x,q.y,r))continue
   const w=all/n*(1.12+.3*go()),H=h*(1.1+.5*go()),d=2.2+1.4*go(),push=r*out*(.62+.5*go())+.25*go()-.5,X=q.x+q.n[0]*push,Y=q.y+q.n[1]*push,Z=top-(r+.5)*h-(r?0:.12*h)+(r?.25*(go()-.5)*h:-.12*go()*h)
   rock(b,X,Y,Z,w,d,H,q.yaw+16*(go()-.5),seed*991+r*397+i,{green:r>0&&go()<.42})
   if(r===0&&go()<ivy)b.at(X,Y,0,q.yaw,g=>F.ivy(g,0,-d/2-.02,top+.05,w*.95,1.4+2.6*go(),seed+i*7,{n:20}))
   if(r>0&&r<rows-1&&go()<.22)F.shrub(b,X+q.n[0]*.5,Y+q.n[1]*.5,Z+H*.42,.6+.5*go(),seed+i*3+r,{n:11})
  }
 }
 // Fallen blocks at the water line.
 const m=round(all/2.6)
 for(let i=0;i<m;i++){const q=at((i+go())*all/m);if(open(q.x,q.y,9))continue;const push=rows*out*.9+.6+2.6*go()**1.8,s=1.1+2.3*go()**1.4;rock(b,q.x+q.n[0]*push,q.y+q.n[1]*push,-10+.35*go(),s*1.2,s,s*1.2,360*go(),seed*77+i,{green:go()<.25})}
}
// A heap of rock in the open sea.
function skerry(b,x,y,r,h,seed,o={}){
 const go=random(seed),n=round(8+r*1.8)
 for(let i=0;i<n;i++){const a=i*2.4+go(),q=r*Math.sqrt(i/n),k=1-.75*q/r,s=(1.6+1.5*go())*(r/5)**.4;rock(b,x+q*cos(a),y+q*sin(a),-10.6+h*k*.5,s*1.5,s*1.3,h*k+1.6,360*go(),seed*53+i,{green:go()<(o.green??.5)})}
 if(r>3)for(let i=0;i<r;i++){const a=go()*TAU,q=r*.45*go();F.shrub(b,x+q*cos(a),y+q*sin(a),-10.6+h*.82,.6+.6*go(),seed+i,{n:10})}
}
// A far island, for the horizon only: a green back in a ring of tall rocks.
function isle(b,x,y,r,h,seed){
 const go=random(seed),k=.62+.25*go(),turn=go()*TAU,lob=a=>1+.16*sin(2*a+seed)+.11*sin(3*a+seed*2)+.06*sin(5*a),n=28
 const at=(q,a)=>{const X=r*q*lob(a)*cos(a),Y=r*q*k*lob(a)*sin(a);return [x+X*cos(turn)-Y*sin(turn),y+X*sin(turn)+Y*cos(turn)]}
 const top=q=>-11+h*(.42+.58*cos(min(1,q)*PI/2)**1.2),R=[1,.78,.55,.3].map(q=>Array.from({length:n},(_,i)=>{const p=at(q,TAU*i/n);return [...p,top(q)+(q<1?h*.10*(hash(seed,i,q)-.5):0)]})),N=(a,c,d)=>unit(cross(sub(c,a),sub(d,a)))
 for(let j=0;j<3;j++)for(let i=0;i<n;i++){const m=(i+1)%n;b.face([R[j][i],R[j][m],R[j+1][m],R[j+1][i]],'Grass',F.tone('ffffff',.86+.2*go()))}
 for(let i=0;i<n;i++)b.face([[x,y,top(0)],R[3][i],R[3][(i+1)%n]],'Grass','ffffff')
 for(const [q,u,w] of [[1.0,.46,1],[1.10,.26,1.0],[1.2,.12,.8]])for(let i=0;i<n;i++){const a=TAU*(i+go()*.6)/n,p=at(q,a),s=r*.30*w*(.7+.6*go());rock(b,p[0],p[1],-13+h*u*.55,s*1.15,s,h*u*(1.05+.35*go())+4,a/PI*180+turn/PI*180+90+30*(go()-.5),seed*17+i+round(q*100),{green:go()<.35})}
 for(let i=0;i<r*.7;i++){const a=go()*TAU,q=.15+.75*go(),p=at(q,a),s=1.8+1.8*go();F.clump(b,p[0],p[1],top(q)+s*.5,[s*1.35,s*1.35,s],8,seed+i,{size:s*1.5,tint:go()<.12?'d9a6ee':'ffffff',mat:'Leaf'})}
}
// A walk of slabs along a path, with curbs. Points are [x,y].
function walk(b,pts,w,z,o={}){
 const p=o.round===false?pts:bend(pts,o.r||3),n=p.length,E=p.map((a,i)=>{const t=unit(sub([...(p[min(n-1,i+1)]),0],[...(p[max(0,i-1)]),0]));return [-t[1],t[0]]}),Q=(i,s)=>[p[i][0]+E[i][0]*s,p[i][1]+E[i][1]*s,z]
 for(let i=0;i<n-1;i++)b.face([Q(i,-w/2),Q(i+1,-w/2),Q(i+1,w/2),Q(i,w/2)],o.mat||'Paving',o.tint||'ffffff')
 // The kerbs. `open(x, y)`: where another way or a court is already, the kerb stops at its edge, so that the kerbs of
 // two ways that meet turn the corner into each other and none runs across.
 const C=.22,open=o.open||(()=>false),at=(i,t,s)=>{const a=Q(i,s),c=Q(i+1,s);return [lerp(a[0],c[0],t),lerp(a[1],c[1],t),z]}
 for(const s of [-1,1])for(let i=0;i<n-1;i++){
  const free=t=>!open(...at(i,t,s*(w/2+C*.5)).slice(0,2)),l=hypot(p[i+1][0]-p[i][0],p[i+1][1]-p[i][1]),m=max(1,ceil(l/.25)),cut=(u,v)=>{for(let k=0;k<12;k++){const t=(u+v)/2;free(t)===free(u)?u=t:v=t}return (u+v)/2},runs=[]
  let from=free(0)?0:null;for(let k=1;k<=m;k++){const u=(k-1)/m,v=k/m;if(free(u)&&!free(v)){runs.push([from,cut(u,v)]);from=null}else if(!free(u)&&free(v))from=cut(u,v)}
  if(from!==null)runs.push([from,1])
  for(const [t0,t1] of runs){if((t1-t0)*l<.02)continue
   const a=at(i,t0,s*w/2),c=at(i,t1,s*w/2),e=at(i,t0,s*(w/2+C)),f=at(i,t1,s*(w/2+C)),u=q=>[q[0],q[1],z+.07],d=q=>[q[0],q[1],z-.1],put=(q,t)=>b.face(s>0?q:q.reverse(),'Trim',t)
   put([u(a),u(c),u(f),u(e)],'f3ddb4');put([a,c,u(c),u(a)],'dcc299');put([d(f),d(e),u(e),u(f)],'dcc299')
   if(t0>0||i===0)put([d(e),d(a),u(a),u(e)],'dcc299');if(t1<1||i===n-2)put([d(c),d(f),u(f),u(c)],'dcc299')}}
}
function bend(p,r){
 const out=[p[0]]
 for(let i=1;i<p.length-1;i++){const a=p[i-1],c=p[i],d=p[i+1],l=hypot(c[0]-a[0],c[1]-a[1]),m=hypot(d[0]-c[0],d[1]-c[1]),k=min(r,l/2,m/2),A=[lerp(c[0],a[0],k/l),lerp(c[1],a[1],k/l)],D=[lerp(c[0],d[0],k/m),lerp(c[1],d[1],k/m)];for(let j=0;j<=6;j++){const t=j/6,u=1-t;out.push([u*u*A[0]+2*u*t*c[0]+t*t*D[0],u*u*A[1]+2*u*t*c[1]+t*t*D[1]])}}
 out.push(p.at(-1));return out
}
// Boxes that carry a walker over a field, and a wall of air along its edge.
function ground(b,p,z,o={}){ // `floor:false` leaves out the boxes, `walls:false` the wall

 const ys=p.map(q=>q[1]),lo=min(...ys),hi=max(...ys),step=o.step||4
 for(let y=lo;y<hi;y+=step){
  const at=v=>{const x=[];for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>v)!==(p[j][1]>v))x.push((p[j][0]-p[i][0])*(v-p[i][1])/(p[j][1]-p[i][1])+p[i][0]);return x.sort((a,c)=>a-c)}
  const A=at(y+step*.5),e=min(hi,y+step)
  if(o.floor!==false)for(let i=0;i+1<A.length;i+=2)b.solid((A[i]+A[i+1])/2,(y+e)/2,z-1,A[i+1]-A[i],e-y+.02,1)
 }
 if(o.walls!==false)for(let i=0;i<p.length;i++){
  // The wall stands wherever the way is not open, to the half metre.
  const a=p[i],c=p[(i+1)%p.length],l=hypot(c[0]-a[0],c[1]-a[1]),n=max(1,ceil(l/.5)),shut=Array.from({length:n},(_,k)=>{const t=(k+.5)/n;return !(o.open&&o.open(lerp(a[0],c[0],t),lerp(a[1],c[1],t)))}),yaw=Math.atan2(c[1]-a[1],c[0]-a[0])*180/PI
  for(let k=0;k<n;k++){if(!shut[k])continue;let e=k;while(e<n&&shut[e])e++;const u=(k+e)/2/n;b.solid(lerp(a[0],c[0],u),lerp(a[1],c[1],u),z-.5,l*(e-k)/n+(e-k===n?.2:0),.5,2.6,{yaw});k=e}
 }
}
// A paved place: the slabs, a bevelled curb that goes into the ground, and what carries a walker.
function pave(b,p,z,o={}){
 if(area(p)<0)p=p.slice().reverse()
 field(b,p,z,o.mat||'Paving',o.tint||'ffffff');if(o.solid!==false)ground(b,p,z,{walls:false,step:o.step||6})
 if(o.curb===false)return
 const n=p.length,N=p.map((a,i)=>{const q=p[(i+1)%n];return unit([q[1]-a[1],a[0]-q[0],0])}),M=p.map((a,i)=>{const u=N[(i+n-1)%n],v=N[i],m=unit(add(u,v)),k=1/max(.4,m[0]*v[0]+m[1]*v[1]);return [m[0]*k,m[1]*k]}),Q=(i,s,e)=>{const a=p[i%n],m=M[i%n];return [a[0]+m[0]*s,a[1]+m[1]*s,z+e]}
 for(let i=0;i<n;i++)for(const [s0,e0,s1,e1] of [[.30,.0,.33,-.03],[.33,-.03,.33,-.6],[0,0,.30,0]])b.face([Q(i,s1,e1),Q(i+1,s1,e1),Q(i+1,s0,e0),Q(i,s0,e0)],'Trim','f3ddb4')
}
// A stone bridge of arches from one place to another, [x,y,z] both. It is level where it lies on the land, `a` metres
// from p and `c` from q, and climbs only over the water: so the ground never comes through it. `green`: roses over it.
function bridge(b,p,q,w=4.2,o={}){
 const {a=1.5,c=1.5}=o,l=hypot(q[0]-p[0],q[1]-p[1]),d=[(q[0]-p[0])/l,(q[1]-p[1])/l],P0=[p[0]+d[0]*a,p[1]+d[1]*a,p[2]],Q0=[q[0]-d[0]*c,q[1]-d[1]*c,q[2]]
 spans(b,P0,Q0,w,o)
 for(const [e,m,yaw] of [[p,a,atan2(d[1],d[0])*180/PI],[q,c,atan2(-d[1],-d[0])*180/PI]])b.at(e[0],e[1],e[2],yaw,h=>{
  h.box(m/2,0,-4.2,m+.02,w,4.2,'Ashlar','f3e2bd',{skip:'bt',chamfer:0});h.face([[-.5,-w/2,.03],[m,-w/2,.03],[m,w/2,.03],[-.5,w/2,.03]],'Paving','ffffff');h.solid(m/2-.25,0,-1,m+.5,w,1.03)
  for(const s of [-1,1]){h.at(s>0?m:0,s*w/2,0,s>0?180:0,g=>{P.crown(g,[[0,0,-.5],[m,0,-.5]],.8,{closed:false});if(m>1)P.balustrade(g,s>0?[0,.17,0]:[.5,.17,0],s>0?[m-.5,.17,0]:[m,.17,0],{pier:3,solid:false})});h.solid(m/2,s*(w/2-.1),0,m,.4,1.2);h.at(-.2,s*(w/2+.15),0,0,g=>pier(g,false))}})
 if(o.green){const n=max(2,round(l/2.5)),yaw=atan2(d[1],d[0])*180/PI;for(let i=0;i<=n;i++){const t=(i+.5)/(n+1),u=max(0,min(1,(t*l-a)/(l-a-c)));b.at(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*u,yaw,h=>bower(h,w,i))}}
}
// A hoop of iron over a way that runs along x, grown over with roses.
function bower(b,w,seed){
 const r=w/2-.12,s=1.5,n=14,f=i=>{const a=PI*i/n;return [0,-r*cos(a),s+r*sin(a)]};for(const y of [-r,r])b.bar([0,y,0],[0,y,s],.09,.09,'Iron','2c6f62')
 for(let i=0;i<n;i++){b.bar(f(i),f(i+1),.08,.08,'Iron','2c6f62');const m=f(i+.5);if((i+seed)%2)F.clump(b,m[0],m[1],m[2],[.5,.34,.30],9,seed*31+i,{size:.5,up:.5,least:-.4,droop:.3,tint:['dcecb0','eef8c4'][i%2]});else F.clump(b,m[0],m[1],m[2]+.05,[.42,.32,.28],6,seed*17+i,{mat:'Blossom',size:.44,up:.6,least:-.2,dark:.8,tint:['ffc2d4','ff9dbb','fff0ea'][(i+seed)%3]})}
}
function spans(b,p,q,w,o){
 const l=hypot(q[0]-p[0],q[1]-p[1]),dz=q[2]-p[2],yaw=Math.atan2(q[1]-p[1],q[0]-p[0])*180/PI,foot=-15-min(p[2],q[2]),n=o.arches||max(1,round(l/9)),bay=(l-1.6)/n,span=bay-1.5,rise=min(3.2,span*.42),spring=-1.15-rise
 b.at(p[0],p[1],p[2],yaw,h=>{
  h.with([1,0,0,0,0,1,0,0,dz/l,0,1,0],g=>{
   const A=Array.from({length:n},(_,i)=>P.open(.8+(i+.5)*bay,span,foot,spring,{rise,n:18}))
   for(const s of [0,1])g.at(s?l:0,s?w/2:-w/2,0,s?180:0,e=>{P.wall(e,0,l,foot,0,s?A.map(a=>({...a,x:l-a.x})):A,{t:.55});for(const a of A){const c={...a,w:span,x:s?l-a.x:a.x};P.voussoirs(e,c,{w:.48,count:19,proud:.1})}P.crown(e,[[0,0,-.5],[l,0,-.5]],.8,{closed:false});P.balustrade(e,[0,.17,0],[l,.17,0],{pier:bay/2,solid:false})})
   for(const a of A)for(let j=0;j<18;j++){const f=m=>{const t=PI*m/18;return [a.x-span/2*cos(t),spring+rise*sin(t)]},B=f(j),C=f(j+1);g.face([[B[0],w/2-.55,B[1]],[C[0],w/2-.55,C[1]],[C[0],.55-w/2,C[1]],[B[0],.55-w/2,B[1]]],'Ashlar','e8d6b2')}
   // The piers, with a cutwater on either side.
   for(let i=0;i<=n;i++){const x=.8+i*bay,t=i%n?1.5:.75,c=i===0?x-.4:i===n?x+.4:x;for(const e of [-1,1]){const y=e*(w/2);g.at(c,y,0,e>0?180:0,k=>{const T=spring+.2,u=t/2;for(const [a0,a1] of [[[-u,0],[0,-1.0]],[[0,-1.0],[u,0]]])k.face([[a0[0],a0[1],foot],[a1[0],a1[1],foot],[a1[0],a1[1],T],[a0[0],a0[1],T]],'Ashlar','f3e2bd');k.face([[-u,0,T],[0,-1.0,T],[0,0,T+.9]],'Trim',T.trim);k.face([[0,-1.0,T],[u,0,T],[0,0,T+.9]],'Trim',T.trim)})}
    for(const s of [-1,1]){const X=c+s*t/2;g.face(s<0?[[X,w/2-.55,foot],[X,.55-w/2,foot],[X,.55-w/2,spring],[X,w/2-.55,spring]]:[[X,.55-w/2,foot],[X,w/2-.55,foot],[X,w/2-.55,spring],[X,.55-w/2,spring]],'Ashlar','e8d6b2')}}
   g.face([[0,-w/2,.03],[l,-w/2,.03],[l,w/2,.03],[0,w/2,.03]],'Paving','ffffff')
  })
  const a=Math.atan2(dz,l)*180/PI,L=hypot(l,dz)+.6
  h.at(0,0,0,-90,g=>{g.solid(0,l/2,dz/2-.97,w,L,1,{pitch:a});for(const s of [-1,1])g.solid(s*(w/2-.1),l/2,dz/2-.4,.4,L,2.4,{pitch:a})})
 })
}
// An arch in the cliff with water running out of it. Faces -Y, its crown under z.
function culvert(b,w,z,wheel,seed=1){
 const r=w/2,sill=-8.0,q=P.open(0,w,sill,-5.6,{n:16})
 P.wall(b,-r-1.5,r+1.5,-13,z,[q],{t:2.2});for(const s of [-1,1])b.box(s*(r+.95),-.2,-13,1.5,.7,13+z-1.5,'Ashlar','f3e2bd',{skip:'b'});P.voussoirs(b,q,{w:.7,count:13,proud:.2})
 b.sweep([[-r-1.7,0,z-.5],[r+1.7,0,z-.5]],P.cornice(.9),'Trim',T.trim)
 b.face([[-r,2.1,sill],[r,2.1,sill],[r,2.1,-5.6+r],[-r,2.1,-5.6+r]],'GlowTeal','ffffff')
 b.face([[-r,-.35,sill+.25],[r,-.35,sill+.25],[r,2.1,sill+.25],[-r,2.1,sill+.25]],'Water','ffffff')
 for(let i=0;i<5;i++){const t=i/5,u=(i+1)/5,Y=v=>-.35-.9*v*v,Z=v=>sill+.25-2.5*v**1.7;b.face([[-r*.85,Y(u),Z(u)],[r*.85,Y(u),Z(u)],[r*.85,Y(t),Z(t)],[-r*.85,Y(t),Z(t)]],'Fall','ffffff',{uv:[[0,1-u],[1,1-u],[1,1-t],[0,1-t]]})}
 b.light(0,-1.2,sill+1.6,{range:11,power:2.2,color:'8fd8ee'})
 if(wheel){const c=[0,.35,-6.35],R=r*.93;for(const y of [.05,.75])b.hoop([0,y,c[2]],R,.10,[1,0,0],[0,0,1],'Brass','ffffff',36,6);b.hoop(c,R*.45,.08,[1,0,0],[0,0,1],'Brass','ffffff',22,6);b.bar([0,-.4,c[2]],[0,1.2,c[2]],.3,.3,'Iron','4b5058')
  for(let i=0;i<12;i++){const a=TAU*i/12;b.bar([0,.4,c[2]],[R*cos(a),.4,c[2]+R*sin(a)],.12,.12,'Wood','d8a878');b.with([cos(a),0,-sin(a),R*cos(a),0,1,0,.4,sin(a),0,cos(a),c[2]+R*sin(a)],g=>g.box(0,0,-.05,.6,.75,.09,'Wood','ffdcb4'))}}
 F.ivy(b,-r*.6,-.5,z,w*.8,2.2,seed);F.ivy(b,r*.9,-.5,z,w*.6,1.6,seed+3)
}
// The causeway runs to -Y from the origin, at height 0, on arches. Banner piers every bay.
function causeway(b,L,w=9.4){
 const bay=12,n=round(L/bay),X=w/2
 b.face([[-X-.6,-L,.02],[X+.6,-L,.02],[X+.6,0,.02],[-X-.6,0,.02]],'Paving','fff2dc');for(const y of [-L+.5,-.5])b.box(0,y,.02,2*X-1.78,.28,.015,'Gilt','ffffff',{skip:'b'});b.solid(0,-L/2,-1,w+1.2,L,1.02)
 for(const s of [-1,1]){b.box(s*(X-.75),-L/2,.02,.28,L-.72,.015,'Gilt','ffffff',{skip:'b'})
  b.at(s*(X+.6),0,0,s*90,g=>{const A=Array.from({length:n},(_,i)=>P.open(-s*(i+.5)*bay,bay-3,-13,-5.6,{rise:3.6,n:14}));P.wall(g,s>0?-L:0,s>0?0:L,-13,0,A,{t:1.2});for(const q of A)P.surround(g,q,{w:.55,proud:.14,sill:false});P.crown(g,s>0?[[-L,0,-.62],[0,0,-.62]]:[[0,0,-.62],[L,0,-.62]],.95,{closed:false,step:.7})})}
 // The undersides of the arches, between the reveals of the two walls (a wall draws its own).
 for(let i=0;i<n;i++){const y=-(i+.5)*bay,k=14,q=j=>{const a=PI*j/k;return [y-4.5*cos(a),-5.6+3.6*sin(a)]};for(let j=0;j<k;j++){const A=q(j),B=q(j+1);b.face([[-X+.6,B[0],B[1]],[X-.6,B[0],B[1]],[X-.6,A[0],A[1]],[-X+.6,A[0],A[1]]],'Ashlar','e8d6b2')}
  for(const e of [-4.5,4.5]){const f=[[-X+.6,y+e,-13],[X-.6,y+e,-13],[X-.6,y+e,-5.6],[-X+.6,y+e,-5.6]];b.face(e<0?f.slice().reverse():f,'Ashlar','e8d6b2')}}
 for(let i=0;i<n;i++)for(const s of [-1,1])P.balustrade(b,[s*(X+.2),-i*bay-.7,0],[s*(X+.2),-(i+1)*bay+.7,0],{ends:false,pier:5.3})
 for(let i=0;i<=n;i++)for(const s of [-1,1])b.at(s*(X+.3),-i*bay,0,0,g=>pier(g,i%2===0||i===n))
}
// A square post with a lamp; a tall one carries banners on the two faces that are met.
function pier(g,tall){
 const h=tall?4.6:2.1
 g.box(0,0,-1,1.5,1.5,1.5,'Trim','f1dcb4',{skip:'b'});g.box(0,0,.5,1.2,1.2,h-.9,'Ashlar','ffffff',{skip:'b'});g.box(0,0,h-.45,1.5,1.5,.22,'Trim',T.trim);g.box(0,0,h-.23,1.3,1.3,.23,'Trim','f1dcb4')
 P.lamp(g,0,0,h,.46,{range:12,power:1.5,light:tall});if(tall)for(const a of [0,180])g.at(0,0,0,a,k=>P.banner(k,0,-.6,h-.7,.92,2.7,{off:.14}));g.solid(0,0,0,1.5,1.5,h)
}
module.exports={soften,area,inside,away,field,rock,cliff,skerry,isle,walk,bend,ground,pave,bridge,culvert,causeway,pier}
