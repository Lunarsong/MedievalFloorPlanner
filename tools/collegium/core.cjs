// The Collegium family: geometry core. Metres, Z up, X east, Y north, right handed.
// A Builder collects polygons by material. Every polygon carries metric UVs (one unit is one
// repeat of its material), a tint in linear colour and, where it is curved, smooth normals.
const {PI,sin,cos,hypot,abs,max,min,round,floor,ceil,sqrt,atan2}=Math
const TAU=2*PI
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const len=a=>hypot(a[0],a[1],a[2])
const unit=a=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l]}
const lerp=(a,b,t)=>a+(b-a)*t
const mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t))
const clamp=(x,a=0,b=1)=>max(a,min(b,x))
const hash=(...v)=>{
 let h=2166136261
 for(const x of v){h=Math.imul(h^round(x*1000),16777619);h^=h>>>13;h=Math.imul(h,1540483477)}
 return ((h^(h>>>15))>>>0)/4294967296
}
// A small deterministic stream, for things that are scattered.
const random=seed=>{let s=(seed*2654435761)>>>0||1;return ()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}}
const srgb=h=>[0,2,4].map(i=>{const v=parseInt(h.slice(i,i+2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4})
const colours=new Map()
const colour=c=>{
 if(Array.isArray(c))return c
 if(!colours.has(c))colours.set(c,srgb(c))
 return colours.get(c)
}
const repeats=require('./materials.cjs').repeats
// What is flat, lit from within or water has no arris to round.
const SHARP=new Set(['Inlay','Gilt','Stained','StainedTeal','Lamp','Glow','GlowTeal','Glass','GlassTeal','GlassAmber','Water','Fall','Foliage','Runner','Scroll','Banner','BannerStill','Cloth','Aether','Crystal','Ember','Ice','Jelly','JellyLight','Lava','Bog'])

class Builder{
 // `unit`: how many metres one unit of the drawing is. A large house is drawn small and grows as it is made.
 constructor(unit=1){this.unit=unit;this.parts=new Map();this.m=[unit,0,0,0,0,unit,0,0,0,0,unit,0];this.stack=[];this.shade=null;this.colliders=[];this.lights=[];this.doors=[]}
 part(mat){
  let p=this.parts.get(mat)
  if(!p){
   if(!(mat in repeats))throw Error('No such material: '+mat)
   this.parts.set(mat,p={pos:[],nor:[],uv:[],col:[],idx:[]})
  }
  return p
 }
 // Transforms. Each call applies before what is already on the stack.
 at(x,y,z,yaw,fn,scale=1){
  this.stack.push(this.m)
  const a=(yaw||0)*PI/180,c=cos(a),s=sin(a),[sx,sy,sz]=Array.isArray(scale)?scale:[scale,scale,scale]
  this.m=compose(this.m,[c*sx,-s*sy,0,x,s*sx,c*sy,0,y,0,0,sz,z])
  fn(this);this.m=this.stack.pop()
 }
 // Any rigid or affine matrix, as three rows of four.
 with(m,fn){this.stack.push(this.m);this.m=compose(this.m,m);fn(this);this.m=this.stack.pop()}
 // Metres to a unit of what is drawn now.
 get k(){const m=this.m;return hypot(m[0],m[4],m[8])}
 // At life size (or `by` times it) about the same origin: a step, a rail or a chair is as large in a great house as in a small one.
 life(fn,by=1){const s=by/this.k;this.with([s,0,0,0, 0,s,0,0, 0,0,s,0],fn)}
 // Heights over z at life size, the plan as it is: a counter or a desk that is long, and no higher than a person's waist.
 low(z,fn){const s=1/this.k;this.with([1,0,0,0, 0,1,0,0, 0,0,s,z*(1-s)],fn)}
 point(p){const m=this.m;return [m[0]*p[0]+m[1]*p[1]+m[2]*p[2]+m[3],m[4]*p[0]+m[5]*p[1]+m[6]*p[2]+m[7],m[8]*p[0]+m[9]*p[1]+m[10]*p[2]+m[11]]}
 dir(p){const m=this.m;return unit([m[0]*p[0]+m[1]*p[1]+m[2]*p[2],m[4]*p[0]+m[5]*p[1]+m[6]*p[2],m[8]*p[0]+m[9]*p[1]+m[10]*p[2]])}
 get mirrored(){const m=this.m;return m[0]*(m[5]*m[10]-m[6]*m[9])-m[1]*(m[4]*m[10]-m[6]*m[8])+m[2]*(m[4]*m[9]-m[5]*m[8])<0}
 // A convex polygon, counterclockwise seen from outside.
 face(pts,mat,tint='ffffff',o={}){
  let q=pts.map(p=>this.point(p)),uv=o.uv,nn=o.normals&&o.normals.map(n=>this.dir(n)),tints=o.tints
  if(this.mirrored){q=q.slice().reverse();uv=uv&&uv.slice().reverse();nn=nn&&nn.slice().reverse();tints=tints&&tints.slice().reverse()}
  // The first corner may be degenerate (a pole of a lathe): take the widest normal.
  let n=[0,0,0]
  for(let i=1;i<q.length-1;i++)n=add(n,cross(sub(q[i],q[0]),sub(q[i+1],q[0])))
  if(len(n)<1e-9)return
  n=unit(n)
  const rep=repeats[mat]||1
  if(!uv){
   if(abs(n[2])>.75)uv=q.map(p=>[p[0]/rep,p[1]/rep])
   else{
    const t=unit([-n[1],n[0],0]),v=cross(n,t)
    uv=q.map(p=>[dot(p,t)/rep,dot(p,v)/rep])
   }
  }
  const p=this.part(mat),base=p.pos.length/3,c=colour(tint)
  for(let i=0;i<q.length;i++){
   const a=q[i],m=nn?nn[i]:n,k=this.shade?this.shade(this.unit===1?a:mul(a,1/this.unit),m):1,t=tints?colour(tints[i]):c
   p.pos.push(a[0],a[1],a[2]);p.nor.push(m[0],m[1],m[2]);p.uv.push(uv[i][0],uv[i][1])
   p.col.push(clamp(t[0]*k),clamp(t[1]*k),clamp(t[2]*k))
  }
  for(let i=1;i<q.length-1;i++)p.idx.push(base,base+i,base+i+1)
 }
 // Both sides of a thin sheet.
 sheet(pts,mat,tint,o={}){
  this.face(pts,mat,tint,o)
  this.face(pts.slice().reverse(),mat,tint,{...o,uv:o.uv&&o.uv.slice().reverse(),normals:o.normals&&o.normals.slice().reverse().map(n=>mul(n,-1))})
 }
 // x, y are the middle and z the foot. `skip` leaves out faces: any of b t n s e w.
 // Arrises are rounded (`chamfer` metres, 0 for none): a narrow face between two, shaded from one to the other.
 box(x,y,z,w,d,h,mat,tint,o={}){
  const skip=o.skip||'',least=min(w,d,h),c=o.chamfer??(SHARP.has(mat)||least<.045?0:min(.028,.16*least))
  const mid=[x,y,z+h/2],half=[w/2,d/2,h/2],has=(a,s)=>!skip.includes([['w','e'],['s','n'],['b','t']][a][s>0?1:0])
  const V=(a,s)=>mid.map((m,k)=>m+s[k]*(half[k]-(k!==a&&c&&has(k,s[k])?c:0)))
  const N=(a,s)=>[0,1,2].map(k=>k===a?s[a]:0)
  const put=(pts,ns,out)=>{
   const n=cross(sub(pts[1],pts[0]),sub(pts[2],pts[0]))
   if(dot(n,out)<0){pts.reverse();ns?.reverse()}
   this.face(pts,mat,tint,ns?{normals:ns}:{})
  }
  for(let a=0;a<3;a++)for(const s of [-1,1]){
   if(!has(a,s))continue
   const [i,j]=[0,1,2].filter(k=>k!==a),g=(p,q)=>{const r=[0,0,0];r[a]=s;r[i]=p;r[j]=q;return r}
   put([g(-1,-1),g(1,-1),g(1,1),g(-1,1)].map(q=>V(a,q)),null,N(a,g(0,0)))
   if(!c)continue
   if(i>a||j>a)for(const k of [i,j])if(k>a){const l=3-a-k;for(const t of [-1,1])if(has(k,t)){
    const e=r=>{const q=[0,0,0];q[a]=s;q[k]=t;q[l]=r;return q},A=e(-1),B=e(1)
    put([V(a,A),V(a,B),V(k,B),V(k,A)],[N(a,A),N(a,B),N(k,B),N(k,A)],A.map((v,m)=>m===l?0:v))
   }}
   if(a===0)for(const p of [-1,1])for(const q of [-1,1])if(has(1,p)&&has(2,q)){const r=[s,p,q];put([0,1,2].map(k=>V(k,r)),[0,1,2].map(k=>N(k,r)),r)}
  }
 }
 // A bar between two points, its four arrises rounded.
 bar(a,b,w,d,mat,tint,o={}){
  const t=unit(sub(b,a)),s=unit(cross(t,abs(t[2])>.97?[0,1,0]:[0,0,1])),u=cross(s,t),c=min(w,d)*.27,W=w/2,D=d/2
  const q=[[-W+c,-D],[W-c,-D],[W,-D+c],[W,D-c],[W-c,D],[-W+c,D],[-W,D-c],[-W,-D+c]],ns=[[0,-1],[0,-1],[1,0],[1,0],[0,1],[0,1],[-1,0],[-1,0]]
  const at=([i,j])=>add(mul(s,i),mul(u,j)),A=q.map(p=>add(a,at(p))),B=q.map(p=>add(b,at(p))),n=ns.map(at)
  for(let i=0;i<8;i++){const j=(i+1)%8;this.face([A[j],A[i],B[i],B[j]],mat,tint,{normals:[n[j],n[i],n[i],n[j]]})}
  if(o.caps??max(w,d)>.075){this.face(A,mat,tint);this.face(B.slice().reverse(),mat,tint)}
 }
 // A profile of [radius, height] turned about the upright axis, bottom first. Corners sharper
 // than `crease` degrees stay sharp.
 lathe(profile,n,mat,tint,o={}){
  const from=(o.from||0)*PI/180,to=(o.to??360)*PI/180,full=abs(to-from-TAU)<1e-6,rep=(repeats[mat]||1)/this.k
  const crease=cos((o.crease??38)*PI/180)
  const segs=[]
  let v=0
  for(let i=0;i<profile.length-1;i++){
   const [r0,z0]=profile[i],[r1,z1]=profile[i+1],l=hypot(r1-r0,z1-z0)
   if(l<1e-6)continue
   segs.push({r0,z0,r1,z1,nr:(z1-z0)/l,nz:-(r1-r0)/l,v0:v,v1:v+=l})
  }
  const rmax=max(...profile.map(p=>p[0])),around=o.turns??max(1,round(rmax*(to-from)/rep))
  for(let s=0;s<segs.length;s++){
   const g=segs[s],a=segs[s-1],b=segs[s+1]
   const blend=(k,q)=>q&&g.nr*q.nr+g.nz*q.nz>crease?unit([g.nr+q.nr,0,g.nz+q.nz]):[g.nr,0,g.nz]
   const n0=blend(0,a),n1=blend(1,b)
   for(let i=0;i<n;i++){
    const A=from+(to-from)*i/n,B=from+(to-from)*(i+1)/n,m=(A+B)/2
    const P=(r,z,t)=>[r*cos(t),r*sin(t),z],N=(q,t)=>o.facet?[q[0]*cos(m),q[0]*sin(m),q[2]]:[q[0]*cos(t),q[0]*sin(t),q[2]]
    const u0=around*i/n,u1=around*(i+1)/n
    const pts=[P(g.r0,g.z0,A),P(g.r0,g.z0,B),P(g.r1,g.z1,B),P(g.r1,g.z1,A)]
    const uv=o.uv?[[0,0],[1,0],[1,1],[0,1]].map(([x,y])=>o.uv((i+x)/n,(s+y)/segs.length)):[[u0,g.v0/rep],[u1,g.v0/rep],[u1,g.v1/rep],[u0,g.v1/rep]]
    const ns=[N(n0,A),N(n0,B),N(n1,B),N(n1,A)]
    const t=o.tints?[o.tints[s],o.tints[s],o.tints[s+1],o.tints[s+1]]:undefined
    let keep=[0,1,2,3]
    if(g.r0<1e-6)keep=[0,2,3];else if(g.r1<1e-6)keep=[0,1,2]
    const pick=q=>q&&keep.map(k=>q[k])
    if(o.inside)this.face(pick(pts).reverse(),mat,tint,{uv:pick(uv).reverse(),normals:pick(ns).reverse().map(x=>mul(x,-1)),tints:t&&pick(t).reverse()})
    else this.face(pick(pts),mat,tint,{uv:pick(uv),normals:pick(ns),tints:pick(t)})
   }
  }
  if(o.cap&&full){
   const [r,z]=profile.at(-1),pts=[]
   for(let i=0;i<n;i++)pts.push([r*cos(TAU*i/n+from),r*sin(TAU*i/n+from),z])
   this.face(pts,mat,tint)
  }
 }
 // A profile of [side, up] drawn along a path. `up` is fixed; side is to the right of the way.
 // Counterclockwise round a building, right is outside. Corners are mitred.
 sweep(path,profile,mat,tint,o={}){
  const up=o.up||[0,0,1],closed=!!o.closed,n=path.length,rep=(repeats[mat]||1)/this.k
  const rings=path.map((p,i)=>{
   const a=i>0||closed?unit(sub(p,path[(i-1+n)%n])):null,b=i<n-1||closed?unit(sub(path[(i+1)%n],p)):null
   const sa=a&&unit(cross(a,up)),sb=b&&unit(cross(b,up))
   let s=sa&&sb?unit(add(sa,sb)):sa||sb
   const k=sa&&sb?1/max(.35,dot(s,sa)):1
   const w=o.width?o.width(i/(closed?n:n-1)):1
   return profile.map(([x,y])=>add(p,add(mul(s,x*k*w),mul(up,y*w))))
  })
  const sides=o.open?profile.length-1:profile.length
  const along=[0];for(let i=1;i<=n;i++)along.push(along[i-1]+len(sub(path[i%n],path[i-1])))
  const across=[0];for(let j=1;j<=profile.length;j++)across.push(across[j-1]+hypot(profile[j%profile.length][0]-profile[j-1][0],profile[j%profile.length][1]-profile[j-1][1]))
  const flat=(i,j)=>{const A=rings[i],B=rings[(i+1)%n],k=(j+1)%profile.length;return unit(cross(sub(B[j],A[j]),sub(A[k],A[j])))}
  // Faces that meet at less than `crease` degrees are shaded as one: curves are round, arrises stay.
  const sharp=cos((o.smooth===true?179:o.crease??42)*PI/180),segs=closed?n:n-1
  const flats=Array.from({length:segs},(_,i)=>Array.from({length:sides},(_,j)=>flat(i,j)))
  const normal=(i,j,di,dj)=>{
   const own=flats[i][j];let s=[0,0,0]
   for(const a of [0,di])for(const b of [0,dj]){
    let x=i+a,y=j+b
    if(closed)x=(x+n)%n;else if(x<0||x>=segs)continue
    if(o.open){if(y<0||y>=sides)continue}else y=(y+sides)%sides
    const f=flats[x][y];if(dot(f,own)>=sharp)s=add(s,f)
   }
   return unit(s)
  }
  for(let i=0;i<segs;i++)for(let j=0;j<sides;j++){
   const k=(j+1)%profile.length,A=rings[i],B=rings[(i+1)%n]
   const uv=[[along[i],across[j]],[along[i+1],across[j]],[along[i+1],across[j+1]],[along[i],across[j+1]]].map(([u,v])=>[u/rep,v/rep])
   this.face([A[j],B[j],B[k],A[k]],mat,tint,{uv,normals:[normal(i,j,-1,-1),normal(i,j,1,-1),normal(i,j,1,1),normal(i,j,-1,1)]})
  }
  if(!closed&&!o.open&&!o.bare){
   this.face(rings[0].slice(),mat,tint);this.face(rings[n-1].slice().reverse(),mat,tint)
  }
 }
 // A ring of round section in any plane: centre, radius, thickness, two axes.
 hoop(c,r,t,u,v,mat,tint,n=48,k=6,from=0,to=TAU){
  const w=unit(cross(u,v)),closed=abs(to-from-TAU)<1e-6
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){
   const P=(a,b)=>{const d=add(mul(u,cos(a)),mul(v,sin(a)));return add(c,add(mul(d,r+t*cos(b)),mul(w,t*sin(b))))}
   const N=(a,b)=>{const d=add(mul(u,cos(a)),mul(v,sin(a)));return add(mul(d,cos(b)),mul(w,sin(b)))}
   const a0=lerp(from,to,i/n),a1=lerp(from,to,(i+1)/n),b0=TAU*j/k,b1=TAU*(j+1)/k
   this.face([P(a0,b0),P(a1,b0),P(a1,b1),P(a0,b1)],mat,tint,{normals:[N(a0,b0),N(a1,b0),N(a1,b1),N(a0,b1)],uv:[[a0*r,b0],[a1*r,b0],[a1*r,b1],[a0*r,b1]]})
  }
  if(!closed)for(const [a,s] of [[from,1],[to,-1]]){
   const pts=Array.from({length:k},(_,j)=>{const b=TAU*j/k,d=add(mul(u,cos(a)),mul(v,sin(a)));return add(c,add(mul(d,r+t*cos(b)),mul(w,t*sin(b))))})
   this.face(s>0?pts:pts.reverse(),mat,tint)
  }
 }
 ball(x,y,z,r,mat,tint,n=10,m=6,sz=1){
  this.at(x,y,z,0,b=>b.lathe(Array.from({length:m+1},(_,i)=>{const a=PI*i/m-PI/2;return [max(0,r*cos(a)),r*sin(a)*sz]}),n,mat,tint,{crease:80}))
 }
 // What stops a walker: an upright box, or a ramp when `pitch` is given (degrees, rising to +Y).
 solid(x,y,z,w,d,h,o={}){
  const c=this.point([x,y,z+h/2]),e=this.dir([1,0,0])
  const s=hypot(this.m[0],this.m[4],this.m[8]),sy=hypot(this.m[1],this.m[5],this.m[9]),sz=hypot(this.m[2],this.m[6],this.m[10])
  this.colliders.push({at:c,size:[w*s,d*sy,h*sz],yaw:atan2(e[1],e[0])*180/PI+(o.yaw||0),pitch:o.pitch||0})
 }
 // A leaf of a door, hung at a place: `s` 1 reaches to the left of one who looks along +Y, -1 to the right. `turn`:
 // degrees from shut to open. It is a thing of its own, so that a game can swing it: `draw` makes it at its hinge.
 hang(x,y,z,s,w,h,turn,name,draw,o={}){
  const e=this.dir([1,0,0]),k=this.k,m=new Builder(k);draw(m)
  this.doors.push({at:this.point([x,y,z]),yaw:atan2(e[1],e[0])*180/PI,side:s,size:[w*k,(o.t||.1)*k,h*k],turn,name,leaf:m,open:!!o.open,way:this.point(o.way||[x-s*w,y,z])})
 }
 light(x,y,z,o){const k=this.k;this.lights.push({at:this.point([x,y,z]),...o,range:(o.range||9)*k,power:(o.power||1)*k*k})}
 get triangles(){let n=0;for(const p of this.parts.values())n+=p.idx.length/3;return n}
}
function compose(a,b){
 const r=[]
 for(let i=0;i<3;i++)for(let j=0;j<4;j++)r.push(a[i*4]*b[j]+a[i*4+1]*b[4+j]+a[i*4+2]*b[8+j]+(j===3?a[i*4+3]:0))
 return r
}
// Points of an arc, in degrees, both ends in.
const arc=(cx,cy,r,a,b,n)=>Array.from({length:n+1},(_,i)=>{const t=(a+(b-a)*i/n)*PI/180;return [cx+r*cos(t),cy+r*sin(t)]})
const rect=(x0,y0,x1,y1,z=0)=>[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]]
module.exports={Builder,arc,rect,add,sub,mul,dot,cross,len,unit,lerp,mix,clamp,hash,random,srgb,colour,compose,PI,TAU}
