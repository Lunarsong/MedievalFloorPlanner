// Work in the wall's own coordinates. The walk, shell and fittings all use
// the same openings. Coordinates in front of the face have negative Y.
const {PI,sin,cos}=Math
const stone='Stone',metal='Metal'
function keep(g,K,R,door,f,blind,H,windows,top){
 const {C,trim,gold}=K
 const slit=windows==='slit',grand=windows==='great'
 const solid=(x,w)=>g.wall([[x-w/2,0],[x+w/2,0],[x+w/2,H],[x-w/2,H]],0,.44)
 const width=7,rise=Math.min(H*.305,1.41)
 const light=(x,w,r)=>{
  const narrow=r<.38
  g.lancet(x,0,0,w,H,r,Math.min(narrow?1.58:1.07,H*.29),narrow?.72:rise*.89,true)
 }
 if(blind)solid(0,width)
 else if(door)g.lancet(0,0,0,width,H,1.56,0,rise)
 else if(f===1){
  solid(0,width)
  g.banner(0,-.46,H-.38,Math.min(2.62,H*.59),H-.67)
 }else if(!f||slit&&f%2)light(0,width,.224)
 else{
  const n=grand?1:slit?2:3
  for(let j=0;j<n;j++)light((j-(n-1)/2)*width/n,width/n,grand?1.64:slit?.35:.536)
  g.box(0,-.192,Math.min(1.07,H*.29)-.23,6.31,.53,.169,trim)
 }
 // Preserve broad piers even on unusually long walls. Smaller lights
 // below the state rooms leave the corner turrets visually supported.
 for(const s of [-1,1]){
  const count=Math.max(1,Math.round((R-3.5)/(grand?3.7:6.2))),w=(R-3.5)/count
  for(let i=0;i<count;i++){
   const x=s*(3.5+(i+.5)*w)
   if(top&&!grand&&i===count-1)solid(x,w)
   else light(x,w,slit||!f?.19:grand?.81:.426)
  }
  const x=s*3.51
  g.box(x,-.116,0,.602,.591,H,trim)
  if(!f)g.box(x,-.336,-.15,1.28,1.28,1.34,trim)
  if(!f||f===1||top){
   g.box(x,-.229,H-.491,.973,.851,.303,trim)
   g.box(x,-.232,H-.233,1.035,.924,.152,'dfc394')
  }
  if(!f){
   const t=door?2.03:.002
   g.box(s*(R+t)/2,-.176,-.136,R-t,.682,.935,C.stone,C.rock)
   g.box(s*(R+t)/2,-.211,.798,R-t,.89,.231,trim)
  }
 }
 if(!f||f===1){
  g.box(0,-.117,H-.32,2*R,.75,.321,trim)
  if(!slit)g.box(0,-.51,H-.203,2*R,.048,.073,gold,metal)
 }else g.box(0,.04,H-.323,2*R,.247,.327,C.stone,C.rock)
}
// The pier belongs to the convex corner only once. Each smaller course
// retreats towards the wall. Neither return intrudes into the room.
function pier(g,K,H,base){
 const {C,trim}=K
 const rim=(r,z)=>{
  const a=.536,b=r*.74
  return [[-a,-r,z],[b,-r,z],[r,-b,z],[r,a,z],[-a,a,z]]
 }
 // Rotate a south-east corner to each of the four exterior turns.
 const step=(a,b,z,t,c,m=stone)=>g.loft(rim(a,z),rim(b,t),m,c)
 if(base){
  step(2.43,2.43,-.15,.45,trim)
  step(2.35,2.17,.45,1.72,C.stone,C.rock)
  step(2.21,2.21,1.72,1.88,trim)
  step(2.15,1.69,1.88,2.45,C.stone,C.rock)
 }
 step(1.72,1.72,base?2.45:0,H-.42,C.stone,C.rock)
 step(1.798,1.798,H-.42,H-.188,trim)
 step(1.84,1.84,H-.188,H,'d9c8a7')
}
function crest(g,K,R,D){
 const {C,trim}=K
 for(let i=0;i<4;i++){
  const a=i*PI/2,c=Math.round(cos(a)),s=Math.round(sin(a))
  const run=i%2?D:R,y=i%2?R:D
  const p=(x,d,h)=>[c*x+s*(y+d),s*x-c*(y+d),h]
  const block=(x,w,z,t,depth,lip,col,mat=stone)=>{
   const section=(d,h)=>[p(x-w/2,d,h),p(x+w/2,d,h),p(x+w/2,-.174,h),p(x-w/2,-.174,h)]
   g.loft(section(depth,z),section(lip,t),mat,col)
  }
  const count=Math.round(run*.9),span=2*run/count
  block(0,2*run+.18,-.453,-.297,.808,.908,trim)
  block(0,2*run+.12,-.297,.163,.857,.857,C.stone,C.rock)
  block(0,2*run+.27,.163,.334,.951,.951,trim)
  block(0,2*run+.09,.334,1.035,.702,.702,C.stone,C.rock)
  block(0,2*run+.3,1.035,1.184,.773,.773,trim)
  for(let j=0;j<count;j++){
   const x=span*(j+.5)-run,w=span*.556
   block(x,w,1.184,2.114,.68,.68,C.stone,C.rock)
   block(x,w+.129,2.114,2.301,.77,.77,trim)
   // The broad heads sit on angled stone brackets, not a plain ledge.
   block(x,.5,-1.212,-.721,.229,.697,trim)
   block(x,.63,-.721,-.453,.755,.755,'e0c497')
  }
 }
}
// Stand the southern drums outside the slab. Their radii grow with the
// gate, keeping a clear strip for the archivolt and the two lamps.
function twinSeat(half){
 const r=Math.min(3.27,half-3.91)
 return {r,x:half-.534,y:-(r-.075)}
}
function twin(g,K,r,real,battlements,lantern){
 const {C,trim,gold}=K,n=16,turn=PI/n
 // The rear edge lies within the thickness of the wall even at the
 // flared base. Shift the foot outwards instead of clipping the room.
 const ring=(d,z)=>Array.from({length:n},(_,i)=>{
  const a=turn+i*2*turn
  return [d*cos(a),d*sin(a)-Math.max(0,d-r),z]
 })
 const course=(a,b,z,h,tint=trim,mat=stone)=>g.loft(ring(a,z),ring(b,z+h),mat,tint)
 course(r+.47,r+.47,-.14,.439)
 course(r+.43,r+.18,.299,1.277,C.stone,C.rock)
 course(r+.25,r+.25,1.576,.203)
 course(r+.22,r,1.779,.252)
 course(r,r,2.031,10.17,C.stone,C.rock)
 for(const z of [3.83,9.56]){
  course(r+.067,r+.067,z,.136)
  course(r+.157,r+.157,z+.136,.185)
  if(!real)course(r+.178,r+.178,z+.181,.073,gold,metal)
 }
 // Narrow recessed panels on the exposed facets are outside the plan.
 for(const s of [-1,1])for(const i of [1,2,3,4]){
  const a=i*2*turn*s,d=r*cos(turn)
  const point=(u,t,z)=>[sin(a)*t+cos(a)*u,-cos(a)*t+sin(a)*u,z]
  for(const z of [2.33,5.44,8.07]){
   // A vertical bar's default section is axis aligned. Instead seat
   // both sides of the slot at a constant depth on this facet.
   const edge=h=>[point(-.096,d+.039,h),point(.096,d+.039,h),point(.096,d-.034,h),point(-.096,d-.034,h)]
   g.loft(edge(z),edge(z+1.041),metal,C.edge)
   for(const [h,w] of [[z-.048,.258],[z+1.084,.216]])
    g.bar(point(-w,d,h),point(w,d,h),.288,.146,trim,stone)
  }
 }
 battlements(g,r*cos(turn),n,12.56,true)
 g.banner(0,-r-.265,10.4,Math.min(r*.989,2.98),real?4.82:5.92)
 g.box(0,-r-.269,2.102,.472,1.19,.254,C.edge,metal)
 lantern(g,0,-r-.718,2.324,.575)
}
// Keep the projecting passage below the sill of the first-floor lights.
// The entrance flares out to meet the front order of the carved arch.
function foregate(g,K,H){
 const {trim,gold,C}=K
 g.lancet(0,-1.73,0,7.86,H+.575,2.895,0,2.19,false,true,1.75)
 for(const s of [-1,1]){
  const x=3.777*s
  g.box(x,-1.043,-.13,.738,2.25,.675,trim)
  g.box(x,-1.082,.545,.612,2.107,.207,'edd8b9')
  g.box(x,-1.067,.752,.49,1.975,H-1.135,C.stone,C.rock)
  g.box(x,-1.136,2.343,.598,2.066,.24,trim)
  g.box(x,-1.091,H-.39,.68,2.144,.303,trim)
  g.box(x,-1.112,H-.087,.898,2.247,.48,C.stone,C.rock)
  g.box(x,-1.147,H+.393,.985,2.353,.146,trim)
 }
 g.box(0,-.945,H+.537,8.76,2.271,.152,trim)
 g.box(0,-1.01,H+.479,7.007,2.07,.065,gold,metal)
}
// The centre of a wall walk stays clear. Repeat the brackets at the
// merlon spacing and step out from the stonework below the paving.
function curtain(g,K,span,real){
 const {C,trim,gold}=K
 for(const s of [-1,1]){
  g.box(0,s*1.944,-.312,span,1.028,.423,C.stone,C.rock)
  g.box(0,s*1.972,.111,span,1.132,.142,trim)
  g.box(0,s*1.886,.253,span,.854,.724,C.stone,C.rock)
  g.box(0,s*1.91,.977,span,1.047,.196,trim)
  if(!real)g.box(0,s*2.446,-.028,span,.086,.089,gold,metal)
  const n=Math.max(2,Math.round(span/2.21)),pitch=span/n
  for(let j=0;j<n;j++){
   const x=(j+.5)*pitch-span/2,w=pitch*.567
   const ring=(a,y,z)=>[[x-a/2,-.5*y],[x+a/2,-.5*y],[x+a/2,.5*y],[x-a/2,.5*y]].map(([u,v])=>[u,v+s*1.92,z])
   g.box(x,1.92*s,1.173,w,.814,.798,C.stone,C.rock)
   g.box(x,1.92*s,1.971,w+.116,.973,.148,trim)
   g.loft(ring(w+.116,.973,2.119),ring(w-.056,.826,2.216),stone,trim)
   const bracket=(d,z,b)=>[[x-b,-.11],[x+b,-.11],[x+b,d],[x-b,d]].map(([u,v])=>[u*s,(1.972+v)*s,z])
   g.loft(bracket(.107,-1.482,.212),bracket(.467,-.737,.257),stone,trim)
   g.loft(bracket(.491,-.737,.291),bracket(.538,-.312,.335),stone,'e2c7a2')
  }
 }
}
module.exports={keep,pier,crest,twinSeat,twin,foregate,curtain}
