// A deep entrance on an automatic south run. The rear seat uses the
// ordinary gate opening. There is no separate walk surface or threshold.
const {moulding,pointed,foil}=require('./gothic.cjs')
const {shaft}=require('./gothic-work.cjs')
const {pinnacle}=require('./fronts.cjs')
const {repeats}=require('./campus-uv.cjs')
const {sin,cos,PI}=Math
const styles={classic:'Classic spires',lantern:'Lantern towers'}
const stone='Stone',metal='Metal',pale='f1d7a5'
const front=-4.23
function seat(half,depth){
 const radius=Math.min(2.53,half*.29)
 return {x:Math.min(half*.84,4.26+radius),y:-radius+.046,radius,depth}
}
function porch(g,K,H,curve){
 const {C,gold,trim}=K
 const n=24,r=2.98,spring=.61*H,rise=.728*H-Math.max(0,5-H)*.67
 const head=pointed(0,spring,r,rise,n)
 const throat=pointed(0,H-2.79,2.728,2.292,n)
 const peak=2*H+1.07,drop=Math.min(5.48,1.096*H)
 const rake=x=>peak-drop+drop*(1-Math.abs(x)/4.38)*(1-curve*.00135*Math.abs(x))
 // Flare the soffit into the tall street arch. The section at the room
 // leaves the inner order, its keystone and the floor above in place.
 const cut=t=>(i,d=0)=>{
  const [a,b]=head(i,d),[c,e]=throat(i,d)
  return [a+(c-a)*t,b+(e-b)*t]
 }
 const at=(t,i)=>{
  const [x,z]=cut(t)(i)
  return [x,front*(1-t)+.012*t,z]
 }
 const crown=(t,i)=>{
  const [x,y]=at(t,i)
  return [x,y,rake(x)-1.18*t]
 }
 for(let i=0;i<n;i++){
  const a=at(0,i),b=at(0,i+1),u=at(1,i),v=at(1,i+1)
  g.face([a,b,crown(0,i+1),crown(0,i)],C.rock,C.stone)
  g.face([a,u,v,b],stone,trim)
 }
 for(const s of [-1,1]){
  const i=s===1?n:0
  const inner=t=>[at(t,i).map((v,j)=>j===2?-.23:v),at(t,i),crown(t,i)]
  const side=t=>[[s*4.04,front*(1-t)+.012*t,-.23],[s*4.04,front*(1-t)+.012*t,rake(4.04)-t*1.18]]
  const [a,b,c]=inner(0),[d,e]=side(0),[u,v]=inner(1),[l,m]=side(1)
  const cheek=q=>g.face(s<0?q.reverse():q,C.rock,C.stone)
  cheek([a,d,e,c])
  cheek([a,b,v,u])
  cheek([d,l,m,e])
 }
 for(const t of [.39,.82]){
  const line=Array.from({length:n+1},(_,i)=>cut(t)(i,-.026))
  const y=front*(1-t)
  moulding(g,line,y+.152,.223,.316,pale)
  moulding(g,line,y+.046,.26,.082,gold,false,metal)
  for(const [x,z] of [line[0],line[n]])shaft(g,x,y,-.07,z+.073,.148,K)
 }
 for(const [d,w,Y,color] of [[.067,.254,.198,trim],[.298,.237,.41,C.edge],[.545,.267,.607,trim],[.764,.177,.734,pale]]){
  const line=Array.from({length:n+1},(_,i)=>head(i,d)),y=front-Y
  moulding(g,line,front+.052,w,Y+.052,color)
  moulding(g,line.map(([x,z])=>[x,z+.008]),y+.014,w*.313,.089,gold,false,metal)
  for(const s of [-1,1]){
   const x=s*(r+d)
   g.box(x,(front+y)/2,-.21,w,Y+.109,spring+.213-d*.022,color)
   shaft(g,x,y-.031,-.086,spring+.087-d*.022,w*.389,K)
  }
 }
 for(const s of [-1,1]){
  const x=s*3.61
  g.box(x,front-.41,-.21,1.298,1.23,.67,trim)
  g.box(x,front-.41,.457,1.343,1.256,.116,pale)
  g.box(x,front-.776,2.047,.296,1.179,.163,C.edge,metal)
  g.bar([x,front-.756,1.355],[x,front-1.16,2.084],.114,.127,gold,metal)
  K.lantern(g,x,front-1.196,2.193,.422)
 }
 // The rising verge and the soffit share the same section. Carry a
 // single slate course over the return, tucked beneath the main eave.
 const rakeLine=Array.from({length:25},(_,i)=>[(i-12)*.365,rake((i-12)*.365)])
 const slate=repeats[C.tile],back=.21,Y=front-.587,length=Math.hypot(back-Y,1.41)
 let course=0
 for(let i=0;i<24;i++){
  const [x,z]=rakeLine[i],[u,v]=rakeLine[i+1]
  const next=course+Math.hypot(u-x,v-z)
  g.face([[x,Y,z+.18],[u,Y,v+.18],[u,back,v-1.23],[x,back,z-1.23]],C.tile,C.roof,
   [[0,course],[0,next],[length,next],[length,course]].map(p=>p.map(t=>t/slate)))
  course=next
 }
 moulding(g,rakeLine,front+.117,.416,.783,C.edge)
 moulding(g,rakeLine.map(([x,z])=>[x*.992,z+.009]),Y-.055,.114,.112,gold,false,metal)
 moulding(g,rakeLine.map(([x,z])=>[x,z-.347]),front+.033,.173,.529,trim)
 const z=peak-2.235
 g.hoop([0,front-.161,z],.789,.131,[1,0,0],[0,0,1],trim,stone,32)
 g.face(Array.from({length:32},(_,i)=>[.749*cos(i*PI/16),front-.202,z+.749*sin(i*PI/16)]),'Pigment',C.edge)
 g.hoop([0,front-.263,z],.677,.044,[1,0,0],[0,0,1],gold,metal,32)
 foil(g,0,front-.219,z,.558,pale)
 g.star(0,front-.325,z,.333)
 g.drum(0,Y+.116,peak-.25,.186,.072,.651,gold,metal,8)
 g.jewel(0,Y+.116,peak+.715,.213)
}

// The little rear spires bear on the eaves course, clear of the room
// below. In particular a full-height turret would fill both end windows.
function rear(g,K,R,D,rise){
 for(const s of [-1,1]){
  // The side gable seats behind the projecting verge. A small
  // quatrefoil on a recessed field fits under even the lowest pitch.
  const radius=Math.min(rise*.153,D*.137),z=.17+rise*.395
  const map=p=>p.map(([u,v,t])=>[s*(R-.58-v),s*u,t])
  const local={loft:(l,m,...p)=>g.loft(map(l),map(m),...p),face:(p,...rest)=>g.face(map(p),...rest)}
  const field=Array.from({length:32},(_,i)=>[radius*cos(i*PI/16),-.052,z+radius*sin(i*PI/16)])
  local.face(field,'Pigment',K.C.edge)
  g.hoop(map([[0,-.061,z]])[0],radius,.112,[0,s,0],[0,0,1],K.trim,stone,32)
  g.hoop(map([[0,-.167,z]])[0],radius,.045,[0,s,0],[0,0,1],K.gold,metal,32)
  foil(local,0,-.065,z,radius*.76,pale)
  const star=Array.from({length:16},(_,i)=>{
   const arm=radius*(i%2?.113:i%4?.271:.498)
   return [arm*cos(i*PI/8),-.118,z+arm*sin(i*PI/8)]
  })
  for(let j=0;j<16;j++)local.face([[0,-.257,z],star[j],star[(j+1)%16]],metal,j%2?K.gold:'ffdb81')
  const x=s*(R-.23),y=D-.244
  g.drum(x,y,-.629,.399,1.147,.646,K.trim,stone,12)
  g.band(x,y,.017,1.147,.136,K.gold,metal,12)
  g.band(x,y,.153,1.074,1.436,K.C.stone,K.C.rock,12)
  g.band(x,y,1.539,1.138,.18,K.trim,stone,12)
  pinnacle(g,K,x,y,2.188,1.447,4.681,false)
 }
}

// Eight open arches spring directly from the corbelled gallery.
// A raised lantern sits in the open stage below the pitched spire.
function belfry(g,K,x,y,z,R,style){
 const {trim,gold,C}=K
 const a=PI/8,out=R*.912,span=out*sin(a),r=span*.761
 const height=R*1.27,h=height*.65
 const point=(i,u,v,t)=>[x+u*cos(2*a*i)-v*sin(2*a*i),y+v*cos(2*a*i)+u*sin(2*a*i),z+t]
 for(let i=0;i<8;i++){
  const [u,v]=point(i,span,-out*cos(a),0)
  shaft(g,u,v,z-.052,h+.058,.104*R,K)
  const edge=pointed(0,h,r,height*.26,12)
  const map=(p,d)=>p.map(([s,v,w])=>point(i,s,-out*cos(a)+(d??v),w??v))
  for(let j=0;j<12;j++){
   const l=edge(j),q=edge(j+1)
   const strip=[l,q,[q[0],height],[l[0],height]]
   g.loft(map(strip,.183),map(strip,-.064),stone,trim)
  }
  const curve=Array.from({length:13},(_,k)=>edge(k,.028))
  const local={loft:(l,m,...p)=>g.loft(map(l),map(m),...p),face:(p,...rest)=>g.face(map(p),...rest)}
  moulding(local,curve,-.055,.134,.138,pale)
  moulding(local,curve,-.19,.042,.035,gold,false,metal)
  // The springers over the shafts are shared by neighbouring arches.
  g.band(u,v,z+h-.047,.122*R,height-h+.066,trim,stone,8)
 }
 g.band(x,y,z+height-.07,R*.954,.152,C.edge,metal,16)
 g.drum(x,y,z+height-.168,.274*R,.219*R,.246,C.edge,metal,12)
 const lamp=.332*R
 K.lantern(g,x,y,z+.15*R,lamp)
 g.band(x,y,z+.947*R,.053,.332*R,gold,metal,8)
 g.drum(x,y,z-.042,.276*R,.197*R,.192*R,trim,stone,12)
 if(style==='copper'){
  // Copper lanterns are built on the local origin of the ridge seat.
  const base=z+height+.247
  g.drum(x,y,z+height+.078,R*.923,R*1.119,.14,trim,stone,24)
  g.band(x,y,base-.03,R*1.146,.053,gold,metal,32)
  require('./cupola.cjs').copper(g,K,{R:R*1.07,N:48,count:8,s:R*1.07/6,base,rise:R*1.236,lean:0,carved:true,astral:true})
  return
 }
 pinnacle(g,K,x,y,z+height+.468,R*1.059,R*2.83,true,true)
}

function build(g,K,seat,H,curve){
 const {trim,gold,C}=K,{radius:R,y}=seat
 porch(g,K,H,curve)
 for(const s of [-1,1]){
  const x=s*seat.x,Z=2*H
  const ring=(z,a,b,h,tint=trim,mat=stone)=>g.drum(x,y,z,R*a,R*b,h,tint,mat,16,PI/16)
  ring(-.32,1.132,1.132,1.133)
  ring(.813,1.132,1.023,.407)
  ring(1.215,1.032,1.032,.102,gold,metal)
  // Unroll each drum as one strip. Close the texture seam against the
  // wall and let the engaged shafts hide the joints at the returns.
  const face=i=>[x+R*sin(i*PI/8+PI/16),y+R*cos(i*PI/8+PI/16)]
  for(let i=0;i<16;i++){
   const p=face(i),q=face(i+1),u=2*R*sin(PI/16),m=repeats[C.rock]
   const pts=[[...q,1.307],[...p,1.307],[...p,Z-.458],[...q,Z-.458]]
   const a=(i+1)*PI/8
   g.face(pts,C.rock,C.stone,pts.map((v,j)=>[-(i+(j===0||j===3?1:0))*u/m,v[2]/m]),pts.map(()=>[sin(a),cos(a),0]))
  }
  for(const z of [H-.262,Z-.521]){
   ring(z,1.004,1.073,.178)
   ring(z+.178,1.073,1.073,.091,gold,metal)
   ring(z+.269,1.068,1.018,.118,pale)
  }
  ring(Z-.15,1.013,1.092,.271)
  ring(Z+.121,1.093,1.096,.153)
  const south=y-R*cos(PI/16)
  const rise=H*.267,bottom=1.668,top=H-.68
  const r=Math.max(.491,R*.249),head=pointed(x,top-rise,r,rise,16)
  const path=[[x-r,bottom],...Array.from({length:17},(_,i)=>head(i)),[x+r,bottom]]
  g.prism(path.slice().reverse(),south-.055,.176,C.edge,'Pigment')
  moulding(g,path,south+.149,.164,.368,trim)
  moulding(g,path,south-.204,.054,.062,gold,false,metal)
  const eye=top-rise*.47
  foil(g,x,south-.085,eye,.321*r,pale)
  for(const sign of [-1,1]){
   const a=x+sign*.427*r,w=r*.312
   const arch=pointed(a,top-rise-.05,w,.465,10)
   const ribs=[[a-w,bottom],...Array.from({length:11},(_,i)=>arch(i)),[a+w,bottom]]
   moulding(g,ribs,south-.066,.068,.071,pale)
  }
  g.box(x,south,bottom-.148,2*r+.47,.69,.211,trim)
  g.banner(x,south-.167,Z-.861,R*.723,H*.753,C.rock==='Limestone'?'05627b':C.cloth)
  for(const sign of [-1,1]){
   const u=x+sign*R*.716,v=y-R*.706
   g.band(u,v,.981,.233,Z-.82,trim,stone,8)
   for(const z of [1.227,H-.04,Z-.514]){
    g.drum(u,v,z,.296,.341,.163,trim,stone,8)
    g.band(u,v,z+.163,.342,.082,gold,metal,8)
   }
   pinnacle(g,K,u,v,Z+.447,.428,R*1.1)
  }
  belfry(g,K,x,y,Z+.265,R)
 }
}
module.exports={styles,seat,build,rear,belfry}
