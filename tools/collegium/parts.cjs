// The orders of the Collegium. Each part draws into a Builder at its current transform.
// A front looks south (towards -Y): x runs along it, z is up, y goes into the wall.
const {arc,add,sub,mul,unit,cross,dot,len,lerp,clamp,hash,srgb,PI,TAU}=require('./core.cjs')
const {theme,materials}=require('./materials.cjs')
const {sin,cos,max,min,abs,round,floor,ceil,hypot,sqrt}=Math
const T=theme
// An opening: middle x, width w, sill and spring heights. `rise` 0 is a flat head, w/2 is round.
const open=(x,w,sill,spring,o={})=>({x,w,sill,spring,rise:w/2,n:w>3?28:w>1.4?20:14,...o})
const head=q=>{
 const r=q.w/2,n=q.n
 if(!q.rise)return [[q.x-r,q.spring],[q.x+r,q.spring]]
 return Array.from({length:n+1},(_,i)=>{const a=PI-PI*i/n;return [q.x+r*cos(a),q.spring+q.rise*sin(a)]})
}
const top=q=>q.spring+q.rise
// Curves of a moulding's profile: from p to q, a quarter round that is full (ovolo) or hollow (cavetto), and the
// wave of the two (cyma). `n` pieces each.
const quarter=(p,q,full=true,n=3)=>Array.from({length:n},(_,i)=>{const t=(i+1)/n*PI/2,a=full?sin(t):1-cos(t),c=full?1-cos(t):sin(t);return [lerp(p[0],q[0],a),lerp(p[1],q[1],c)]})
const cyma=(p,q,n=3)=>{const m=[(p[0]+q[0])/2,(p[1]+q[1])/2];return [...quarter(p,m,false,n),...quarter(m,q,true,n)]}
// A square section with its arrises taken off.
const soft=(x0,y0,x1,y1,c=.18*min(abs(x1-x0),abs(y1-y0)))=>[[x0+c,y0],[x1-c,y0],[x1,y0+c],[x1,y1-c],[x1-c,y1],[x0+c,y1],[x0,y1-c],[x0,y0+c]]
// A wall with openings. `t` is its thickness, `back` draws the room's side.
function wall(b,x0,x1,z0,z1,openings=[],o={}){
 const {mat='Ashlar',tint=T.stone,t=.5,back=false,inner=mat,innerTint='fff3da',y=0,reveal='Trim'}=o
 const quad=(a,c,d,e,m=mat,k=tint)=>b.face([a,c,d,e].map(p=>[p[0],y,p[1]]),m,k)
 const rear=(a,c,d,e)=>back&&b.face([c,a,e,d].map(p=>[p[0],y+t,p[1]]),inner,innerTint)
 const both=(...p)=>{quad(...p);rear(...p)}
 // Openings one over the other: the wall is drawn in courses, parted where none of them is cut.
 if(openings.some((q,i)=>openings.some((e,j)=>j>i&&abs(q.x-e.x)<(q.w+e.w)/2-1e-4))){const cut=openings.map(q=>top(q)+.02).sort((a,c)=>a-c).find(z=>openings.every(q=>q.sill>=z||top(q)<=z)&&openings.some(q=>q.sill>=z));if(cut){wall(b,x0,x1,z0,cut,openings.filter(q=>top(q)<=cut),o);return wall(b,x0,x1,cut,z1,openings.filter(q=>q.sill>=cut),o)}}
 let at=x0
 for(const q of openings.slice().sort((a,c)=>a.x-c.x)){
  const l=q.x-q.w/2,r=q.x+q.w/2
  if(l-at>1e-4)both([at,z0],[l,z0],[l,z1],[at,z1])
  if(q.sill-z0>1e-4)both([l,z0],[r,z0],[r,q.sill],[l,q.sill])
  const h=head(q)
  for(let i=0;i<h.length-1;i++)both(h[i],h[i+1],[h[i+1][0],z1],[h[i][0],z1])
  const R=(a,c)=>b.face([[c[0],y,c[1]],[c[0],y+t,c[1]],[a[0],y+t,a[1]],[a[0],y,a[1]]],reveal,T.trim)
  R([l,q.spring],[l,q.sill]);R([r,q.sill],[r,q.spring])
  for(let i=h.length-1;i>0;i--)R(h[i],h[i-1])
  if(q.sill>z0+1e-4)R([l,q.sill],[r,q.sill])
  at=r
 }
 if(x1-at>1e-4)both([at,z0],[x1,z0],[x1,z1],[at,z1])
}
// Moulding round an opening, with a key stone and a sill.
function surround(b,q,o={}){
 const {y=0,w=.26,proud=.09,tint=T.trim,key=true,sill=true,feet=true}=o
 const h=head(q).reverse(),foot=[[q.x+q.w/2,q.sill],[q.x-q.w/2,q.sill]]
 const path=(feet?[foot[0],...h,foot[1]]:h).map(p=>[p[0],y,p[1]])
 // An architrave: a bead at the light, two flats, and a wave to the outer edge.
 b.sweep(path,[[0,-.02],[w,-.02],[w,proud*.8],[w*.95,proud],...cyma([w*.90,proud],[w*.64,proud*.62],2),[w*.60,proud*.62],[w*.58,proud*.46],[w*.22,proud*.46],[w*.20,proud*.62],[w*.12,proud*.72],[w*.04,proud*.62],[0,proud*.4]],'Trim',tint,{up:[0,-1,0]})
 if(key&&q.rise){
  const z=top(q),k=w*.62
  b.face([[q.x-k*.7,y-proud*1.9,z-.06],[q.x+k*.7,y-proud*1.9,z-.06],[q.x+k,y-proud*1.9,z+w*1.35],[q.x-k,y-proud*1.9,z+w*1.35]],'Trim','fffaf0')
  b.face([[q.x-k,y,z+w*1.35],[q.x-k*.7,y,z-.06],[q.x-k*.7,y-proud*1.9,z-.06],[q.x-k,y-proud*1.9,z+w*1.35]],'Trim',tint)
  b.face([[q.x+k*.7,y,z-.06],[q.x+k,y,z+w*1.35],[q.x+k,y-proud*1.9,z+w*1.35],[q.x+k*.7,y-proud*1.9,z-.06]],'Trim',tint)
  b.face([[q.x-k,y-proud*1.9,z+w*1.35],[q.x+k,y-proud*1.9,z+w*1.35],[q.x+k,y,z+w*1.35],[q.x-k,y,z+w*1.35]],'Trim',tint)
  b.face([[q.x-k*.7,y,z-.06],[q.x+k*.7,y,z-.06],[q.x+k*.7,y-proud*1.9,z-.06],[q.x-k*.7,y-proud*1.9,z-.06]],'Trim',tint)
 }
 if(sill){
  b.box(q.x,y-.07,q.sill-.11,q.w+2*w+.16,.34,.12,'Trim',tint,{skip:'n',chamfer:.03});b.box(q.x,y-.035,q.sill-.19,q.w+2*w,.20,.10,'Trim',tint,{skip:'nt'})
  if(q.w>1)for(const s of [-1,1])b.box(q.x+s*(q.w/2+w*.5),y-.05,q.sill-.48,w*.62,.2,.32,'Trim',tint,{skip:'nt',chamfer:.035})
 }
}
// Wedge shaped stones that alternate, for the grand arches.
function voussoirs(b,q,o={}){
 const {y=0,w=.62,proud=.12,count=15}=o,r=q.w/2,d=.012
 for(let i=0;i<count;i++){
  const a=PI*i/count+d,c=PI*(i+1)/count-d,long=i===(count-1)/2?1.35:i%2?1.12:1,p=proud*(i===(count-1)/2?1.9:i%2?1.25:1)
  const P=(t,k,u)=>[q.x+k*cos(t),y-u,q.spring+k*sin(t)*q.rise/r]
  const m=(a+c)/2,R=r+w*long,tint=i%2?'fff0cf':'f3ddb2'
  b.face([P(a,r,p),P(a,R,p),P(m,R,p),P(c,R,p),P(c,r,p),P(m,r,p)],'Trim',tint)
  b.face([P(a,R,p),P(a,R,0),P(c,R,0),P(c,R,p)],'Trim',tint)
  b.face([P(a,r,0),P(a,R,0),P(a,R,p),P(a,r,p)],'Trim',tint);b.face([P(c,R,0),P(c,r,0),P(c,r,p),P(c,R,p)],'Trim',tint)
 }
}
// Panes and bars of an opening. `across` and `up` count the lights of the lower part.
function glaze(b,q,o={}){
 const {y=.28,mat='Glow',tint='ffffff',frame='3a4c4a',bar=.055,across=max(2,round(q.w/.62)),up=max(1,round((q.spring-q.sill)/.95)),both=false,fan=q.rise>.4}=o
 const r=q.w/2,h=head(q),poly=[[q.x-r,q.sill],[q.x+r,q.sill],...h.slice().reverse()].map(p=>[p[0],y,p[1]])
 // The panes are measured from the window's lower left corner: the game draws a room behind a Glow from there.
 const rep=materials[mat].repeat/b.k,uv=poly.map(p=>[(p[0]-q.x+r)/rep,(p[2]-q.sill)/rep])
 // `both`: a room that is walked in. Its glass is one sheet, looked through from either side.
 b.face(poly,mat,tint,{uv})
 const line=(x,z,u,v,k=bar)=>{
  const s=[[x,y-.005,z],[u,y-.005,v]];b.bar(s[0],s[1],k,both?k*1.6:k,'Iron',frame)
 }
 // The casing that the lights are hung in.
 b.sweep([[q.x+r,y,q.sill],...h.slice().reverse().map(p=>[p[0],y,p[1]]),[q.x-r,y,q.sill]],[[-.085,-.01],[.02,-.01],[.02,.09],[-.03,.09],...quarter([-.03,.09],[-.085,.045],true,2)],'Iron',frame,{up:[0,-1,0],closed:true})
 for(let i=1;i<across;i++){const x=q.x-r+q.w*i/across;line(x,q.sill,x,q.spring,i*2===across?bar*1.5:bar)}
 for(let i=1;i<=up;i++){const z=lerp(q.sill,q.spring,i/up);if(i<up||q.rise)line(q.x-r,z,q.x+r,z,i===up?bar*1.5:bar)}
 if(fan){
  const k=.46,n=q.w>2.6?8:6,e=q.rise/r
  for(let i=1;i<n;i++){const a=PI*i/n;line(q.x+r*k*cos(a),q.spring+r*k*e*sin(a),q.x+r*cos(a),q.spring+r*e*sin(a))}
  const g=Array.from({length:n+1},(_,i)=>{const a=PI*i/n;return [q.x+r*k*cos(a),q.spring+r*k*e*sin(a)]})
  for(let i=0;i<n;i++)line(...g[i],...g[i+1])
 }
}
const window=(b,q,o={})=>{surround(b,q,o.surround);glaze(b,q,o)}
// A leaf of a glazed door that fills half of an arch, hung at x = 0 and reaching to -s*r. Stands open by `turn`.
function leaf(b,q,s,o={}){
 const {tint='2c6f62',glass='Stained',t=.075,kick=.92,wood=false}=o,r=q.w/2-.02,n=10,up=u=>q.sill+.02+(q.spring-q.sill)+q.rise*sqrt(max(0,1-((r-u)/r)**2))-.02
 const X=u=>-s*u,top=Array.from({length:n+1},(_,i)=>{const u=r*(1-cos(PI/2*i/n));return [X(u),up(u)]}),w=.13
 const foot=[[X(0),q.sill+.02],[X(r),q.sill+.02]],ring=(s>0?[foot[0],...top,foot[1]]:[foot[1],...top.slice().reverse(),foot[0]]).map(p=>[p[0],0,p[1]])
 b.sweep(ring,[[-w,-t/2],[0,-t/2],[0,t/2],[-w,t/2]],wood?'Wood':'Iron',tint,{up:[0,-1,0],closed:true})
 if(s>0)b.box(X(r)-.01,0,q.sill+.03,.11,t+.05,up(r)-q.sill-.1,wood?'Wood':'Iron',tint,{chamfer:.012}) // the strip that covers the joint
 if(!wood)b.face([ring[0],...ring.slice(1)].reverse().map(p=>p),glass,'ffffff',{uv:[ring[0],...ring.slice(1)].reverse().map(p=>[p[0]/3,p[2]/3])})
 if(wood){ // boards, two raised panels on either side, strap hinges and a ring
  for(const e of [-1,1]){const f=[ring[0],...ring.slice(1)].map(p=>[p[0],e*t*.3,p[2]]);b.face(e>0?f:f.reverse(),'Wood','b98b66')
   const H=q.spring-q.sill,W=r-.36,c=X(r/2);for(const [a,d] of [[.16,.40],[.50,H>2?.96:.92]])b.box(c,e*t*.36,q.sill+H*a,W,.05,H*(d-a),'Wood','f0cfa8',{chamfer:.022});b.box(c,e*t*.4,q.sill+H*.43,r-.2,.06,.13,'Wood',tint)
   for(const u of [.13,.86]){const Z=q.sill+H*u;b.box(X(r*.36),e*(t/2+.012),Z,r*.7,.024,.07,'Brass','ffffff');for(const v of [.1,.35,.6])b.ball(X(r*v),e*(t/2+.03),Z+.035,.02,'Gold','ffffff',6,4)}
   b.ball(X(r-.1),e*(t/2+.03),q.sill+1.0,.035,'Gold','ffffff',8,5);b.hoop([X(r-.1),e*(t/2+.045),q.sill+.91],.075,.013,[1,0,0],[0,0,1],'Gold','ffffff',14,5)}
  return
 }
 const z0=q.sill+.1,mid=X(r/2);b.box(mid,0,z0,r-.2,.045,kick-.14,'Wood','e0b48c',{chamfer:0});b.box(mid,0,z0+.16,r-.6,.062,kick-.46,'Wood','f0cfa8',{chamfer:.015})
 b.bar([X(.06),0,z0+kick-.1],[X(r-.06),0,z0+kick-.1],.09,.07,'Iron',tint)
 for(const z of [1.72,q.spring+.02])b.bar([X(.06),0,z],[X(r-.06),0,z],.045,.05,'Iron',tint)
 for(const k of [1/3,2/3])b.bar([X(r*k),0,z0+kick-.1],[X(r*k),0,up(r*k)-.04],.04,.05,'Iron',tint)
 for(const y of [-1,1]){b.bar([X(r-.07),y*.085,1.02],[X(r-.07),y*.085,1.46],.028,.028,'Gold','ffffff');for(const z of [1.06,1.42])b.bar([X(r-.07),y*.03,z],[X(r-.07),y*.09,z],.022,.022,'Gold','ffffff')}
 for(const z of [.35,q.spring-.25])b.box(X(.02),0,z,.06,t+.04,.2,'Brass','ffffff')
}
// A double door that opens: its two leaves are hung in the opening `q`, `y` behind the face of the wall, and swing inward by `turn`.
function hung(b,q,o={}){
 const {y=.2,turn=96,tint='c99a6c',wood=true,open=false}=o,w=q.w/2-.02,Q={...q,x:0,sill:0,spring:q.spring-q.sill},name=`Door ${wood?'of wood':'of glass'} ${(q.w*b.k).toFixed(2)} by ${((top(q)-q.sill)*b.k).toFixed(2)}${o.kind||''}`
 for(const s of [-1,1])b.hang(q.x+s*(w+.02),y,q.sill,s,w,top(q)-q.sill,-s*turn,name+(s>0?' right':' left'),d=>leaf(d,Q,s,{tint,wood}),{open,way:[q.x,y,q.sill]})
}
// A double door, shut: framed leaves with raised panels, strap hinges with a leaf's point, ring handles.
function door(b,q,o={}){
 const {y=.34,tint='ffffff'}=o,r=q.w/2,h=head(q),H=q.spring-q.sill
 b.face([[q.x-r,q.sill],[q.x+r,q.sill],...h.slice().reverse()].map(p=>[p[0],y,p[1]]),'Wood','b98b66')
 b.sweep([[q.x+r,y,q.sill],...h.slice().reverse().map(p=>[p[0],y,p[1]]),[q.x-r,y,q.sill]],[[-.14,-.01],[.02,-.01],[.02,.08],[-.11,.08],[-.14,.05]],'Wood',tint,{up:[0,-1,0]})
 b.box(q.x,y-.05,q.sill,.16,.10,top(q)-q.sill-.02,'Wood',tint,{skip:'n'})
 const rails=H>1.9?[0,.36,.72,1]:[0,.5,1]
 for(const z of rails)b.box(q.x,y-.035,q.sill+(H-.14)*z,q.w-.1,.07,.16,'Wood',tint,{skip:'n'})
 for(const s of [-1,1]){
  const cx=q.x+s*(r+.02)/2,w=r-.26
  for(let i=0;i<rails.length-1;i++){const z0=q.sill+(H-.14)*rails[i]+.21,z1=q.sill+(H-.14)*rails[i+1]-.05;if(w>.2&&z1-z0>.15)b.box(cx,y-.02,z0,w,.05,z1-z0,'Wood','f0cfa8',{skip:'n',chamfer:.024})}
  for(const z of [.14,.86]){const Z=q.sill+H*z,x=q.x+s*(r-.05);b.box(x-s*r*.34,y-.085,Z,r*.68,.03,.075,'Brass','ffffff',{skip:'n'});b.ball(x-s*r*.70,y-.085,Z+.037,.06,'Brass','ffffff',8,5);for(const k of [.1,.34,.58])b.ball(x-s*r*k,y-.105,Z+.037,.02,'Gold','ffffff',6,4)}
  b.ball(q.x+s*.19,y-.10,q.sill+1.12,.04,'Gold','ffffff',8,5);b.hoop([q.x+s*.19,y-.115,q.sill+1.02],.08,.013,[1,0,0],[0,0,1],'Gold','ffffff',14,5)
 }
}
// A column of the court's order: an attic base, a swelling shaft, a bell of two rows of leaves with
// scrolls at the corners, a square abacus.
function column(b,x,y,z,h,r,o={}){
 const {tint=T.trim,sq=1.5,gilt=false}=o,n=o.n||(r>.25?22:r>.17?16:12),cap=gilt?'f4cf8a':tint,fine=r>.17
 const torus=(R,z0,t,k=4)=>Array.from({length:k+1},(_,i)=>{const a=-PI/2+PI*i/k;return [R+t*cos(a),z0+t+t*sin(a)]})
 b.at(x,y,z,0,g=>{
  g.box(0,0,0,r*2*sq,r*2*sq,r*.40,'Trim',tint,{skip:'b',chamfer:min(.03,r*.1)})
  g.lathe([...torus(r*1.28,r*.40,r*.16),[r*1.20,r*.76],...quarter([r*1.20,r*.76],[r*1.10,r*.90],false,2),...torus(r*1.10,r*.92,r*.09,3),[r*1.03,r*1.14],[r*1.0,r*1.26],[r*1.005,h*.22],[r*.985,h*.45],[r*.93,h*.72],[r*.86,h-r*2.0]],n,'Trim',tint,{crease:50})
  g.lathe([[r*.86,h-r*2.0],...torus(r*.88,h-r*2.0,r*.08,3),[r*.86,h-r*1.8],[r*.87,h-r*1.3],[r*.95,h-r*.9],[r*1.12,h-r*.6],[r*1.30,h-r*.42]],n,'Trim',cap,{crease:40})
  if(fine)for(const [row,z0,k,off] of [[0,h-r*1.80,.82,0],[1,h-r*1.52,1.02,.5]])for(let i=0;i<8;i++)g.at(0,0,z0,(i+off)*45,e=>{
   // A leaf: up the bell, out and over. Its rib stands out.
   const L=[[.88,0,.30,.05],[.95,.42,.36,.08],[1.12,.80,.30,.07],[1.36,.98,.17,.04],[1.46,.84,.03,.01]].map(([R,u,w,c])=>[R*r,u*k*r,w*r,c*r])
   for(let m=0;m<4;m++){const [R0,u0,w0,c0]=L[m],[R1,u1,w1,c1]=L[m+1]
    e.face([[R0+c0,0,u0],[R0,w0,u0],[R1,w1,u1],[R1+c1,0,u1]],'Trim',cap);e.face([[R0,-w0,u0],[R0+c0,0,u0],[R1+c1,0,u1],[R1,-w1,u1]],'Trim',cap)}
  })
  // The scrolls: a coil that winds in to its eye, at each corner.
  if(fine)for(let i=0;i<4;i++){const a=PI/4+i*PI/2,d=r*1.40,u=[cos(a),sin(a),0],c=[d*u[0],d*u[1],h-r*.64],P=Array.from({length:13},(_,k)=>{const t=k/12*TAU*1.25-PI*.5,R=r*lerp(.24,.05,k/12);return add(c,add(mul(u,-R*sin(t)*-1),[0,0,R*cos(t)]))})
   g.sweep(P,soft(-r*.055,-r*.17,r*.055,r*.17,r*.03),gilt?'Gold':'Trim',gilt?'ffffff':tint,{up:[-u[1],u[0],0]});g.ball(c[0],c[1],c[2],r*.10,gilt?'Gold':'Trim',gilt?'ffffff':tint,8,5)}
  g.box(0,0,h-r*.44,r*2*sq*.96,r*2*sq*.96,r*.18,'Trim',tint);g.box(0,0,h-r*.28,r*2*sq*1.06,r*2*sq*1.06,r*.28,'Trim',tint)
 })
}
const cornice=k=>[[0,0],[.06*k,0],[.06*k,.05*k],...quarter([.06*k,.05*k],[.17*k,.16*k],false),[.20*k,.17*k],[.20*k,.21*k],...quarter([.20*k,.21*k],[.29*k,.31*k]),[.45*k,.33*k],[.47*k,.35*k],[.47*k,.50*k],[.49*k,.52*k],...cyma([.49*k,.52*k],[.62*k,.70*k],2),[.63*k,.72*k],[.63*k,.77*k],[.61*k,.80*k],[0,.80*k]]
const rectPath=(x0,y0,x1,y1,z)=>[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]]
// A moulding round a rectangle or along a path, with small brackets below it.
function crown(b,path,k=1,o={}){
 const {closed=true,dentils=true,tint=T.trim,step=.55}=o
 b.sweep(path,cornice(k),'Trim',tint,{closed})
 if(!dentils)return
 for(let i=0;i<(closed?path.length:path.length-1);i++){
  const p=path[i],q=path[(i+1)%path.length],l=hypot(q[0]-p[0],q[1]-p[1]),n=max(1,floor(l/step)),a=Math.atan2(q[1]-p[1],q[0]-p[0])*180/PI
  b.at(p[0],p[1],p[2],a,g=>{for(let j=0;j<n;j++)g.box((j+.5)*l/n,-.28*k,.13*k,.15*k,.30*k,.20*k,'Trim','f1dcb4',{skip:'nt',chamfer:.022*k})})
 }
}
const band=(b,path,w,h,tint=T.trim,mat='Trim',closed=true)=>b.sweep(path,[[0,0],[w*.45,0],...quarter([w*.45,0],[w*.85,h*.26],true,2),[w*.85,h*.34],[w,h*.36],[w*1.04,h*.40],[w*1.04,h*.70],[w,h*.74],...cyma([w*.95,h*.76],[w*.45,h],2),[0,h]],mat,tint,{closed})
function plinth(b,path,h=.9,w=.16,tint='ecd6ac',closed=true){b.sweep(path,[[0,0],[w*1.4,0],[w*1.4,h*.26],...cyma([w*1.36,h*.29],[w,h*.40],2),[w,h*.84],...quarter([w,h*.84],[w*1.14,h*.89],true,2),[w*1.14,h*.93],[w*.9,h*.97],[0,h]],'Ashlar',tint,{closed})}
// A flat pilaster with a base and a capital, standing proud of the wall at x.
function pilaster(b,x,z,h,w=.6,d=.16,o={}){
 const {tint=T.trim}=o
 // The shaft has a sunk panel: a raised border about a flat that lies back.
 const box=(a,c,e,f)=>b.box(x,-(d+c)/2,a,w+2*c,d+c,e,'Trim',tint,{skip:f||'n'})
 box(z,.10,.30);box(z+.30,.06,.12);box(z+.42,.02,.08)
 const z0=z+.5,z1=z+h-.62,m=min(.09,w*.17);b.box(x,-d/2+.012,z0,w-.02,d-.024,z1-z0,'Trim',tint,{skip:'nbt',chamfer:0})
 for(const s of [-1,1])b.box(x+s*(w/2-m/2),-d/2,z0,m,d,z1-z0,'Trim',tint,{skip:'nbt'});for(const a of [z0,z1-m*1.4])b.box(x,-d/2,a,w-.01,d,m*1.4,'Trim',tint,{skip:'nbt'})
 box(z+h-.62,.05,.10);box(z+h-.52,.0,.18,'nbt');box(z+h-.34,.05,.12);box(z+h-.22,.10,.22)
 if(o.gilt)b.box(x,-d-.03,z+h-.50,w*.42,.05,.16,'Gold','ffffff',{skip:'n'})
}
// Stones laid long and short up a corner.
function quoins(b,x,y,z,h,sx,sy,o={}){
 const {step=.5,p=.07,thin=0}=o,n=round(h/step) // `thin`: how far a block goes into a wall that has a room behind it
 for(let i=0;i<n;i++){
  const long=i%2?.82:.52,wide=i%2?.52:.82,t=hash(i,x,y)>.5?'fff8e6':'f1dfba'
  if(thin){b.box(x-sx*(long/2-p),y-sy*(thin-p)/2,z+i*h/n+.015,long,thin+p,h/n-.03,'Trim',t,{skip:'b'});b.box(x-sx*(thin-p)/2,y-sy*(thin+wide-p)/2,z+i*h/n+.015,thin+p,wide-p-thin,h/n-.03,'Trim',t,{skip:'b'});continue}
  b.box(x-sx*(long/2-p),y-sy*(wide/2-p),z+i*h/n+.015,long,wide,h/n-.03,'Trim',t,{skip:'b'})
 }
}
// Turned balusters between a foot and a rail, from a to b (both on the ground line).
function balustrade(b,p,q,o={}){
 const {h=1.05,step=.36,r=.085,pier=3.6,tint=T.trim,ends=true,solid=true}=o
 const l=hypot(q[0]-p[0],q[1]-p[1]),dz=q[2]-p[2],a=Math.atan2(q[1]-p[1],q[0]-p[0])*180/PI
 b.at(p[0],p[1],p[2],a,g=>{
  const slope=dz/l,bays=max(1,round(l/pier)),L=l/bays
  const run=(x0,x1,z,w,t)=>{
   const P=(x,y,u)=>[x,y,u+slope*x]
   const s=soft(-w/2,z,w/2,z+t,.035)
   for(let i=0;i<8;i++){const A=s[i],B=s[(i+1)%8];g.face([P(x0,A[0],A[1]),P(x0,B[0],B[1]),P(x1,B[0],B[1]),P(x1,A[0],A[1])],'Trim',tint)}
   for(const [x,k] of [[x0,-1],[x1,1]]){const c=s.map(v=>P(x,v[0],v[1]));g.face(k>0?c:c.reverse(),'Trim',tint)}
  }
  for(let i=0;i<bays;i++){
   const x0=i*L+.2,x1=(i+1)*L-.2;run(x0,x1,0,.34,.16);run(x0,x1,h-.16,.36,.16)
   const n=max(1,round((x1-x0)/step))
   for(let j=0;j<n;j++){
    const x=lerp(x0,x1,(j+.5)/n),H=h-.32
    g.at(x,0,.16+slope*x,0,e=>e.lathe([[r*.95,0],[r*.95,H*.07],[r*.62,H*.10],[r*.56,H*.14],[r*.92,H*.22],[r*1.17,H*.32],[r*1.05,H*.44],[r*.66,H*.60],[r*.44,H*.76],[r*.46,H*.84],[r*.78,H*.87],[r*.80,H*.92],[r*.9,H*.94],[r*.9,H]],8,'Trim',tint,{crease:62}))
   }
  }
  for(let i=ends?0:1;i<=(ends?bays:bays-1);i++){
   const x=i*L;g.box(x,0,slope*x-.02,.42,.42,h+.06,'Trim',tint,{skip:'b'});g.box(x,0,slope*x+h+.04,.50,.50,.06,'Trim',tint);g.box(x,0,slope*x+h+.09,.56,.56,.10,'Trim',tint)
   if(o.balls)g.ball(x,0,slope*x+h+.38,.22,'Trim',tint,12,8)
  }
  if(solid&&abs(dz)<.01)g.solid(l/2,0,0,l,.36,h+.4)
 })
}
// A pitched roof over a rectangle. `profile` is a list of [inset, height] from the eaves in.
function hip(b,w,d,profile,mat,tint,o={}){
 const {over=.6,z=0,ribs=0,ridge=o.trim||'Gold',ridgeTint='ffffff',eave=T.trim,soffit=true,ends=1}=o
 const X=w/2+over,Y=d/2+over,rep=(mat==='Seam'?4:2)/b.k,fineness=o.curve?3:1,ring=p=>{const a=max(0,X-p[0]*ends),c=max(0,Y-p[0]);return [[-a,-c],[a,-c],[a,c],[-a,c]].map(q=>[q[0],q[1],z+p[1]])}
 if(fineness>1){
  // The profile's points are joined by a curve, and the slope is shaded as one.
  const src=profile,g=i=>src[clamp(i,0,src.length-1)];profile=[src[0]]
  for(let i=0;i<src.length-1;i++)for(let m=1;m<=fineness;m++){const t=m/fineness,[a,c,d,e]=[g(i-1),g(i),g(i+1),g(i+2)];profile.push([0,1].map(k=>.5*(2*c[k]+(d[k]-a[k])*t+(2*a[k]-5*c[k]+4*d[k]-e[k])*t*t+(3*c[k]-a[k]-3*d[k]+e[k])*t*t*t)))}
 }
 const grade=i=>{const [p,q]=[profile[max(0,i)],profile[min(profile.length-1,i+1)]];return unit([q[1]-p[1],0,q[0]-p[0]])}
 const lean=(i,k)=>{const a=add(grade(min(i,profile.length-2)),grade(max(0,i-1))),u=unit(a),[sx,sy]=[[0,-1],[1,0],[0,1],[-1,0]][k],e=k%2?ends:1,f=unit([u[0]/e,0,u[2]]);return [sx*f[0],sy*f[0],f[2]]}
 let v=0
 for(let i=0;i<profile.length-1;i++){
  const A=ring(profile[i]),B=ring(profile[i+1]),l=hypot(profile[i+1][0]-profile[i][0],profile[i+1][1]-profile[i][1])
  for(let k=0;k<4;k++){
   const j=(k+1)%4,ax=k%2,s=k<2?1:-1,U=p=>s*p[ax]/rep
   let pts=[A[k],A[j],B[j],B[k]],uv=[[U(A[k]),v/rep],[U(A[j]),v/rep],[U(B[j]),(v+l)/rep],[U(B[k]),(v+l)/rep]]
   if(len(sub(B[j],B[k]))<1e-4){pts=pts.slice(0,3);uv=uv.slice(0,3)}
   const ns=[lean(i,k),lean(i,k),lean(i+1,k),lean(i+1,k)].slice(0,pts.length)
   if(LAID[mat]&&!(fineness>1))sheath(b,[A[k],A[j],B[j],B[k]],mat,tint,{v0:v,u0:U(A[k])*rep,seed:k*2.3+X})
   else b.face(pts,mat,tint,{uv,...fineness>1&&{normals:ns}})
  }
  for(let k=0;k<4;k++)if(ridge)LAID[mat]?roll(b,add(A[k],[0,0,.02]),add(B[k],[0,0,.02]),.15,ridge,ridgeTint):b.bar(add(A[k],[0,0,.02]),add(B[k],[0,0,.02]),.17,.17,ridge,ridgeTint)
  v+=l
 }
 const last=ring(profile.at(-1)),flat=len(sub(last[0],last[3]))>.05&&len(sub(last[0],last[1]))>.05
 if(flat){b.face(last,o.deck||'Seam',tint);if(ridge)for(let k=0;k<4;k++)b.bar(last[k],last[(k+1)%4],.17,.17,ridge,ridgeTint)}
 else if(ridge){const [p,q]=len(sub(last[0],last[1]))>.05?[last[0],last[1]]:[last[0],last[3]];if(len(sub(p,q))>.05)LAID[mat]?roll(b,add(p,[0,0,.04]),add(q,[0,0,.04]),.2,ridge,ridgeTint):b.bar(add(p,[0,0,.06]),add(q,[0,0,.06]),.26,.26,ridge,ridgeTint)}
 if(ribs)for(let k=0;k<4;k++){
  // Seams run up the slope and stop where they meet a hip.
  const half=k%2?Y:X,deep=k%2?X:Y,n=round(2*half/ribs),a=k*90,into=k%2?ends:1,along=k%2?1:ends
  for(let i=1;i<n;i++){
   const x=-half+2*half*i/n;let prev=[x,-deep,z+profile[0][1]]
   for(let m=1;m<profile.length;m++){
    const [i0,z0]=profile[m-1],[i1,z1]=profile[m],reach=(half-abs(x))/along
    let t=1;if(i1>reach)t=clamp((reach-i0)/(i1-i0))
    const p=[x,-deep+into*lerp(i0,i1,t),z+lerp(z0,z1,t)]
    const gold=o.gilt&&i%o.gilt===0;if(len(sub(p,prev))>.05)b.at(0,0,0,a,g=>gold?rib(g,prev,p,'ffffff','Gold',2.3):rib(g,prev,p,o.ribTint||tint,mat,o.gilt?1.9:1))
    prev=p;if(t<1)break
   }
  }
 }
 if(soffit){
  const e=profile[0][1]+z
  b.sweep(rectPath(-X,-Y,X,Y,e),[[-over-.1,-.12],[0,-.12],[.02,-.08],...cyma([.02,-.08],[.13,.05],2),[.13,.09],[.06,.10],[.04,.06],[-over-.1,.02]],'Trim',eave,{closed:true})
 }
}
function rib(g,a,c,tint,mat,k=1){
 const t=unit(sub(c,a)),s=unit(cross(t,[0,0,1])),n=cross(s,t),w=.035*k,h=.085*k
 const P=(p,i,k)=>add(p,add(mul(s,i*w),mul(n,k*h)))
 g.face([P(a,1,0),P(c,1,0),P(c,.5,1),P(a,.5,1)],mat,tint);g.face([P(c,-1,0),P(a,-1,0),P(a,-.5,1),P(c,-.5,1)],mat,tint);g.face([P(a,.5,1),P(c,.5,1),P(c,-.5,1),P(a,-.5,1)],mat,tint)
}
// Slates or tiles on a slope, laid in courses: each lies on the one below, and its foot throws a line of shade.
// q: eave left, eave right, ridge right, ridge left, seen from outside (the ridge's two may be one point).
// `v0` is how far up the slope the eave already is, so that a roof of several slopes goes on. Other stuffs lie flat.
const LAID={Slate:{step:.4,lip:.045},Barrel:{step:1/3,lip:.05}}
function sheath(b,q,mat,tint,o={}){
 const {v0=0,seed=1}=o,c=LAID[mat]&&{step:LAID[mat].step/b.k,lip:LAID[mat].lip/b.k},rep=materials[mat].repeat/b.k,[A,B,C,D]=q,e=unit(sub(B,A)),N=unit(cross(sub(B,A),sub(len(sub(C,A))>1e-3?C:D,A))),up=unit(cross(N,e)),u=p=>dot(sub(p,A),e),rise=p=>dot(sub(p,A),up)
 const H=rise(D),uv=p=>[(u(p)+(o.u0||0))/rep,(rise(p)+v0)/rep];if(H<1e-3)return
 const flat=()=>b.face([A,B,C,...len(sub(C,D))>1e-3?[D]:[]],mat,tint,{uv:[A,B,C,...len(sub(C,D))>1e-3?[D]:[]].map(uv)})
 if(!c||H<c.step*.8||o.plain)return flat()
 const base=srgb(tint),L=h=>lerp3(A,D,h/H),R=h=>lerp3(B,C,h/H),first=ceil((v0+1e-3)/c.step-.26+1e-6)
 const hs=[0];for(let k=first;;k++){const h=(k+.26)*c.step-v0;if(h>H-.12)break;if(h>.1)hs.push(h)}hs.push(H)
 // Weather: the eaves are darker, the ridge bleached, and the slope is of broad patches.
 const tone=(p,h)=>{const w=p[0]*.21+p[1]*.17,s=p[2]*.4+seed,n=sin(w*2.1+s)*.5+sin(w*.83-s*1.7+2)*.5,k=lerp(.84,1.10,h/H)*(1+.085*n),m=max(0,n-.35)*.22;return [clamp(base[0]*k*(1-m)),clamp(base[1]*k*(1+m*.25)),clamp(base[2]*k*(1-m*.8))]}
 for(let i=0;i<hs.length-1;i++){
  const a=L(hs[i]),d=R(hs[i]),f=L(hs[i+1]),g=R(hs[i+1]),w=len(sub(d,a)),n=max(1,round(w*b.k/4)),lift=add3=>add(add3,mul(N,c.lip))
  for(let j=0;j<n;j++){
   const p=lerp3(a,d,j/n),q=lerp3(a,d,(j+1)/n),r=lerp3(f,g,(j+1)/n),s=lerp3(f,g,j/n),P=lift(p),Q=lift(q),one=len(sub(r,s))<1e-3,pts=one?[P,Q,r]:[P,Q,r,s]
   b.face(pts,mat,tint,{uv:(one?[p,q,r]:[p,q,r,s]).map(uv),tints:[tone(p,hs[i]),tone(q,hs[i]),tone(r,hs[i+1]),...one?[]:[tone(s,hs[i+1])]]})
   const k=t=>tone(t,hs[i]).map(x=>x*.45);b.face([p,q,Q,P],mat,tint,{uv:[uv(p),uv(q),uv(q),uv(p)],tints:[k(p),k(q),k(q),k(p)]})
  }
 }
}
// The roll that covers a ridge or a hip: half round pieces, each over the next.
function roll(b,p,q,r,mat,tint){
 const l=len(sub(q,p));if(l<.05)return
 const d=unit(sub(q,p)),s=unit(cross(d,[0,0,1])),n=cross(s,d),k=max(1,round(l/.62)),A=[-.35,.35,1.0,PI-1.0,PI-.35,PI+.35]
 const at=(t,a,R)=>add(lerp3(p,q,t),add(mul(s,R*cos(a)),mul(n,R*sin(a)))),N=a=>add(mul(s,cos(a)),mul(n,sin(a)))
 for(let i=0;i<k;i++){const t0=i/k,t1=min(1,(i+1.12)/k);for(let j=0;j<A.length-1;j++)b.face([at(t0,A[j],r*1.12),at(t0,A[j+1],r*1.12),at(t1,A[j+1],r*.94),at(t1,A[j],r*.94)].reverse(),mat,tint,{normals:[N(A[j]),N(A[j+1]),N(A[j+1]),N(A[j])].reverse()})
  if(i===0||k<40)b.face(A.map(a=>at(t0,a,r*1.12)),mat,tint)}
 b.face(A.map(a=>at(1,a,r*.94)).reverse(),mat,tint)
}
const lerp3=(a,b,t)=>[0,1,2].map(i=>lerp(a[i],b[i],t))
// A two sided roof along a path at eaves height: straight, bent or round. Ends are gables.
function ridge(b,path,half,h,mat,tint,o={}){
 const {over=.5,closed=false,cap='Gold',capTint='ffffff',gable='Ashlar',under='Wood',curve=0}=o
 // `curve`: how far the slope sinks between eave and ridge, so that the eaves flare.
 const W=half+over,drop=-over*h/half,n=curve?4:1
 const line=Array.from({length:n+1},(_,i)=>{const t=i/n;return [W*(1-t),lerp(drop,h,t)-curve*4*t*(1-t)*.25*h]})
 const back=path.slice().reverse(),laid=LAID[mat]
 for(const p of [path,back]){
  if(laid){
   const m=p.length,segs=closed?m:m-1,dir=i=>unit(sub(p[(i+1)%m],p[(i+m)%m])),ring=i=>{const a=i>0||closed?dir(i-1+m):null,c=i<m-1||closed?dir(i%m):null,r=d=>[d[1],-d[0],0],s=a&&c?unit(add(r(a),r(c))):r(a||c),k=a&&c?1/max(.35,dot(s,r(a))):1;return line.map(([x,z])=>add(p[i%m],[s[0]*x*k,s[1]*x*k,z]))}
   let u0=0;for(let i=0;i<segs;i++){const A=ring(i),B=ring(i+1);let v=0;for(let j=0;j<n;j++){sheath(b,[A[j],B[j],B[j+1],A[j+1]],mat,tint,{v0:v,u0,seed:i+(p===back?7:0)});v+=hypot(line[j+1][0]-line[j][0],line[j+1][1]-line[j][1])}u0+=len(sub(p[(i+1)%m],p[i]))}
  }else b.sweep(p,line,mat,tint,{open:true,closed})
  b.sweep(p,line.slice().reverse().map(([x,z])=>[x,z-.14]),under,'c9a27c',{open:true,closed})
  b.sweep(p,[[W-.05,drop-.18],[W+.03,drop-.18],[W+.09,drop-.06],[W+.03,drop+.03],[W-.05,drop+.03]],'Trim',T.trim,{closed})
 }
 if(laid)for(let i=0;i<(closed?path.length:path.length-1);i++)roll(b,add(path[i],[0,0,h+.0]),add(path[(i+1)%path.length],[0,0,h+.0]),.2,cap,capTint)
 else b.sweep(path,[[-.15,h-.05],[.15,h-.05],[.12,h+.10],[0,h+.17],[-.12,h+.10]],cap,capTint,{closed})
 if(closed)return
 for(const [p,q] of [[path[0],path[1]],[path.at(-1),path.at(-2)]]){
  const t=unit(sub(p,q)),s=[-t[1],t[0],0],P=(x,z)=>add(p,add(mul(s,x),[0,0,z]))
  b.face([P(-half,0),P(half,0),P(half,.0),P(0,h-.16),P(-half,0)].filter((v,i,a)=>!i||len(sub(v,a[i-1]))>1e-6).slice(0,3),gable,T.stone)
  const e=p=>add(p,mul(t,.03))
  for(const k of [-1,1])b.bar(e(P(k*W,drop-.02)),e(P(0,h+.0)),.16,.24,'Trim',T.trim)
 }
}
// A turned finial: a foot, a ball, a needle.
function finial(b,x,y,z,s=1,mat='Gold'){
 b.at(x,y,z,0,g=>g.lathe([[.34,0],[.36,.10],[.20,.18],[.14,.42],[.24,.50],[.40,.72],[.43,.92],[.34,1.12],[.14,1.28],[.10,1.40],[.17,1.48],[.10,1.58],[.06,1.9],[0,2.6]],12,mat,'ffffff',{crease:60}),s)
}
// A hanging of cloth from a gilt rod, its top at z, facing -Y. `pole` sets it off the wall.
function banner(b,x,y,z,w=1.3,h=w*3,o={}){
 // Rows enough to bend in the wind: the game moves them by uv (cloth_wind.glsl). `still`: in a room, where it hardly stirs.
 const {off=.22,rod=true,still=false,hang=true}=o,n=8,m=18,Y=u=>y-off-.05*sin(u*TAU)
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){
  const u0=i/n,u1=(i+1)/n,v0=j/m,v1=(j+1)/m,S=(u,v)=>[x+(u-.5)*w,Y(u)-.05*sin(v*3)*v,z-h*v-max(0,v*3-2)*.16*w*(1-abs(2*u-1))]
  // One smooth normal at each point: faces that share an edge must move as one.
  const N=(u,v)=>unit([-.05*TAU*cos(u*TAU)/w,-1,.05*(3*v*cos(3*v)+sin(3*v))/h])
  b.face([S(u0,v1),S(u1,v1),S(u1,v0),S(u0,v0)],still?'BannerStill':'Banner','ffffff',{uv:[[u0,1-v1],[u1,1-v1],[u1,1-v0],[u0,1-v0]],normals:[N(u0,v1),N(u1,v1),N(u1,v0),N(u0,v0)]})
 }
 if(rod){
  b.bar([x-w*.62,y-off,z+.03],[x+w*.62,y-off,z+.03],.07,.07,'Gold','ffffff')
  for(const s of [-1,1]){b.ball(x+s*w*.64,y-off,z+.03,.085,'Gold','ffffff',8,6);if(hang)b.bar([x+s*w*.42,y,z+.03],[x+s*w*.42,y-off,z+.03],.05,.05,'Brass','ffffff')}
 }
}
// The lamp of the place: a lit glass in a gilt cage. r is its radius.
function lamp(b,x,y,z,r=.22,o={}){
 b.at(x,y,z,0,g=>{
  g.lathe([[r*.2,0],[r*.75,r*.12],[r*.9,r*.3],[r*.82,r*.38]],8,'Brass','ffffff',{facet:true})
  g.lathe([[r*.62,r*.38],[r*.84,r*1.4],[r*.80,r*1.9]],8,'Lamp','ffffff',{facet:true})
  for(let i=0;i<8;i+=2){const a=(i+.0)*PI/4;g.bar([r*.66*cos(a),r*.66*sin(a),r*.36],[r*.88*cos(a),r*.88*sin(a),r*1.92],r*.11,r*.11,'Brass','ffffff')}
  g.lathe([[r*1.12,r*1.88],[r*1.05,r*2.02],[r*.6,r*2.44],[r*.22,r*2.66],[r*.16,r*2.9],[r*.22,r*3.0],[0,r*3.4]],8,'Brass','ffffff',{facet:true})
 })
 if(o.light!==false)b.light(x,y,z+r*1.2,{range:o.range||9,power:o.power||1,color:'ffc372'})
}
function sconce(b,x,z,o={}){
 const y=o.y||0;b.box(x,y-.04,z-.12,.16,.08,.5,'Brass','ffffff',{skip:'n'});b.bar([x,y-.05,z-.02],[x,y-.34,z+.02],.05,.05,'Brass','ffffff');lamp(b,x,y-.34,z+.03,.16,{light:o.light??false})
}
function hanging(b,x,y,z,drop,r=.5,o={}){
 b.bar([x,y,z],[x,y,z-drop],.04,.04,'Brass','ffffff');lamp(b,x,y,z-drop-r*3.3,r,{range:o.range||12,power:o.power||1.6,light:o.light})
}
// Nested rings about a crystal. Radius r, its middle at z.
function armillary(b,x,y,z,r,o={}){
 const t=o.t||.035*r,rings=[[1.50,.1,1],[.62,.5,.90],[1.25,2.1,.80],[.25,1.2,.70]]
 for(const [pitch,yaw,s] of rings){
  const u=[cos(yaw),sin(yaw),0],v=[-sin(yaw)*cos(pitch),cos(yaw)*cos(pitch),sin(pitch)]
  b.hoop([x,y,z],r*s,t*(s===1?1.25:1),u,v,'Gold','ffffff',r>1?56:28,r>1?8:6)
  if(s===1&&r>1)for(let i=0;i<24;i++){const a=TAU*i/24,p=k=>[x+k*(cos(a)*u[0]+sin(a)*v[0]),y+k*(cos(a)*u[1]+sin(a)*v[1]),z+k*(cos(a)*u[2]+sin(a)*v[2])];b.bar(p(r*.90),p(r*1.06),t*(i%6?.5:1.2),t*(i%6?.5:1.2),'Gold','ffffff')}
 }
 b.bar([x,y,z-r*1.08],[x,y,z+r*1.14],t*.9,t*.9,'Brass','ffffff')
 crystal(b,x,y,z,r*.30)
}
function crystal(b,x,y,z,r,mat='Crystal'){
 b.at(x,y,z,0,g=>g.lathe([[0,-r*1.5],[r*.66,-r*.62],[r*.8,r*.2],[r*.62,r*.78],[r*.1,r*1.66],[0,r*1.72]],6,mat,'ffffff',{facet:true,turns:1}))
}
// A ring or disc on the ground. Inlays stand a little proud: no two surfaces share a plane.
function disc(b,x,y,z,r0,r1,mat,tint,n=48,o={}){
 for(let i=0;i<n;i++){
  const A=((o.from||0)+((o.to??360)-(o.from||0))*i/n)*PI/180,B=((o.from||0)+((o.to??360)-(o.from||0))*(i+1)/n)*PI/180,P=(r,a)=>[x+r*cos(a),y+r*sin(a),z]
  b.face(r0>0?[P(r0,A),P(r1,A),P(r1,B),P(r0,B)]:[[x,y,z],P(r1,A),P(r1,B)],mat,tint)
 }
}
// The compass star, laid flat. `points` pairs of two tones.
function star(b,x,y,z,r,o={}){
 const n=o.points||8,hi=o.hi||'f0bd62',lo=o.lo||'b67c30',mat=o.mat||'Inlay'
 for(let i=0;i<n;i++){
  const a=TAU*i/n+PI/2,R=r*(i%2?.62:1),w=r*(i%2?.15:.20),q=(k,s)=>[x+k*cos(a+s),y+k*sin(a+s),z],h=PI/n
  b.face([[x,y,z],q(w,-h),q(R,0)],mat,lo);b.face([[x,y,z],q(R,0),q(w,h)],mat,hi)
 }
}
// A flight rising towards +Y from y0. Returns nothing; its ramp stops and carries a walker.
function stairs(b,x,y0,z0,w,rise,run,o={}){
 const n=max(1,ceil(rise/.17)),h=rise/n,d=run/n,{tint='fbeccb',mat='Trim',under=0,side='Ashlar',sideTint=T.stone}=o
 for(let i=0;i<n;i++){
  const y=y0+i*d,z=z0+i*h
  b.face([[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y,z+h],[x-w/2,y,z+h]],mat,'e2cb9f')
  b.face([[x-w/2,y,z+h],[x+w/2,y,z+h],[x+w/2,y+d,z+h],[x-w/2,y+d,z+h]],mat,tint)
  for(const s of [-1,1]){
   const X=x+s*w/2,q=[[X,y,z0-under],[X,y+d,z0-under],[X,y+d,z+h],[X,y,z+h]];b.face(s>0?q:q.reverse(),side,sideTint)
  }
 }
 const L=hypot(rise,run),p=Math.atan2(rise,run)*180/PI
 // The slab's upper face runs through the tread noses.
 const k=.5,my=y0+run/2+k*sin(p*PI/180)/2,mz=z0+rise/2-k*cos(p*PI/180)/2+.04
 b.solid(x,my,mz-k/2,w,L,k,{pitch:p})
}
// A pot with a shrub's earth in it. Planting stands on it.
function pot(b,x,y,z,s=1,tint='cf7d48'){
 b.at(x,y,z,0,g=>{g.lathe([[.26,0],[.30,.04],[.24,.10],[.36,.34],[.46,.56],[.43,.66],[.52,.72],[.52,.82],[.44,.82],[.40,.74]],14,'Paint',tint,{crease:45});g.lathe([[.42,.75],[0,.78]],14,'Paint','54391f')},s)
}
// Gilt work along a ridge: a rail on little posts, points and rings by turns.
function crest(b,p,q,o={}){
 const {h=.55,step=.7,mat='Gold'}=o,l=len(sub(q,p)),n=max(1,round(l/step)),d=unit(sub(q,p)),a=Math.atan2(d[1],d[0])*180/PI
 b.at(p[0],p[1],p[2],a,g=>{
  g.bar([0,0,h*.16],[l,0,h*.16],.045,.045,mat,'ffffff');g.bar([0,0,h*.52],[l,0,h*.52],.03,.03,mat,'ffffff')
  for(let i=0;i<=n;i++){const x=l*i/n;g.at(x,0,0,0,e=>e.lathe([[.028,0],[.028,h*.55],[.065,h*.62],[.03,h*.70],[.045,h*.78],[0,h*(i%2?1.0:1.3)]],6,mat,'ffffff',{crease:60}))
   if(i<n)g.hoop([x+l/n/2,0,h*.34],h*.17,.016,[1,0,0],[0,0,1],mat,'ffffff',12,4)}
 })
}
// What a person steps on, leans on or lights is drawn at life size, however large the house is (Builder.life).
const times=(p,k)=>p.map(v=>v*k)
const human={
 balustrade:(b,p,q,o)=>b.k===1?balustrade(b,p,q,o):(k=>b.life(g=>balustrade(g,times(p,k),times(q,k),o)))(b.k),
 stairs:(b,x,y0,z0,w,rise,run,o={})=>b.k===1?stairs(b,x,y0,z0,w,rise,run,o):(k=>b.life(g=>stairs(g,x*k,y0*k,z0*k,w*k,rise*k,run*k,{...o,under:(o.under||0)*k})))(b.k),
 lamp:(b,x,y,z,r,o)=>b.k<=1.2?lamp(b,x,y,z,r,o):(k=>b.life(g=>lamp(g,x*k,y*k,z*k,r,o),1.2))(b.k/1.2),
 sconce:(b,x,z,o={})=>b.k<=1.25?sconce(b,x,z,o):(k=>b.life(g=>sconce(g,x*k,z*k,{...o,y:(o.y||0)*k}),1.25))(b.k/1.25)
}
module.exports={sheath,roll,leaf,hung,quarter,cyma,soft,crest,open,head,top,wall,surround,voussoirs,glaze,window,door,column,cornice,crown,band,plinth,pilaster,quoins,hip,rib,ridge,finial,banner,hanging,armillary,crystal,disc,star,pot,rectPath,...human}
