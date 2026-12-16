// Projecting architectural orders, in metres from the fitted wall plane.
const {pointed,moulding,foil}=require('./gothic.cjs')
const {sin,cos,PI}=Math
const {sweep}=require('./timber.cjs')
const {repeats,spireUV}=require('./campus-uv.cjs')
const arch=(x,z,r,h,n=24)=>Array.from({length:n+1},(_,j)=>pointed(x,z,r,h,n)(j))
function pinnacle(g,K,x,y,z,R,h,flag,round=false){
 const {C,gold,trim}=K,n=round?36:12
 g.drum(x,y,z-.49,R*.73,R,.41,trim,'Stone',n)
 // A folded metal drip reaches the exact first course of the roof.
 g.drum(x,y,z-.08,R,R*1.025,.085,gold,'Metal',n)
 g.drum(x,y,z+.005,R*1.025,R*1.093,.079,gold,'Metal',n)
 const radius=j=>R*(.031+1.062*(1-j/10)**1.68)
 const p=(i,j,t=0,d=0)=>{
  const a=i*2*PI/n,r=radius(j)+d
  return [x+cos(a)*r-sin(a)*t,y+sin(a)*r+cos(a)*t,z+.084+j*h/10]
 }
 let course=0
 for(let j=0;j<10;j++){
  const uv=spireUV(n,repeats[C.tile],radius(j),radius(j+1),h/10,course)
  // Differentiate the taper so the large lantern roofs catch one
  // continuous highlight. The six standing seams remain crisp.
  const normal=(i,k)=>[cos(i*2*PI/n),sin(i*2*PI/n),R*1.062*1.68*(1-k/10)**.68/h]
  for(let i=0;i<n;i++)g.face([p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)],C.tile,C.roof,uv,
   round?[normal(i,j),normal(i+1,j),normal(i+1,j+1),normal(i,j+1)]:undefined)
  course=uv[2][1]
 }
 // A continuous, tapering seam leaves daylight between adjacent ribs
 // even on the narrow porch pinnacles, right up to the brass finial.
 for(let i=0;i<n;i+=n/6){
  const rings=Array.from({length:11},(_,j)=>{
   const w=Math.min(.034,radius(j)*.28),seat=-w*Math.tan(PI/n)
   return [p(i,j,w,seat),p(i,j,-w,seat),p(i,j,-w*.65,w*1.34),p(i,j,w*.65,w*1.34)]
  })
  sweep(g,rings,gold,'Metal')
 }
 g.drum(x,y,z+h,.15,.042,.66,gold,'Metal',8)
 if(flag)g.pennant(x,y,z+h+.21,1.14)
}
// A shallow blind lancet on the solid flanking drums. Fit the base to
// the plinth and the crown under the cordon, even on a short gatehouse.
function niche(g,K,x,y,H){
 const {C,trim,gold}=K
 const spring=H-1.88,z=1.69
 const head=arch(x,spring,.566,1.066,16)
 const path=[[x-.566,z],...head,[x+.566,z]]
 g.prism(path.slice().reverse(),y-.048,.206,C.edge,'Pigment')
 moulding(g,path,y+.135,.17,.321,trim)
 moulding(g,path,y-.181,.039,.048,gold,false,'Metal')
 const eye=spring+.234
 foil(g,x,y-.061,eye,.364,trim)
 g.star(x,y-.151,eye,.259)
 for(const s of [-1,1]){
  const reach=.162
  const ribs=[[x+s*.222-reach,z],...arch(x+s*.222,spring-.413,reach,.33,10),[x+s*.222+reach,z]]
  moulding(g,ribs,y-.054,.074,.09,trim)
 }
 g.box(x,y,z-.172,1.497,.552,.206,trim)
 g.box(x,y,z-.19,1.337,.476,.054,gold,'Metal')
}
function gatefront(g,K,width,H){
 const {C,gold,trim}=K
 // A real deep reveal. The smaller original lancet remains the constraint
 // on clearance. No second door, lintel or threshold across the walk.
 const y=-2.14
 g.lancet(0,y,0,8.16,H+.16,2.59,0,1.92,false,true,2.15)
 const e=H+.08,h=H+4.46
 const hood=[[-4.49,e-.1],[-2.87,e+.85],[0,h+.16],[2.87,e+.85],[4.49,e-.1]]
 // Fan from the middle of the bed so both swept haunches stay below the coping.
 const profile=[[0,e],[4.08,e],hood[3],hood[2],hood[1],[-4.08,e]]
 const cheek=v=>profile.map(([x,z])=>[x,v,z])
 const front=cheek(y-.061),back=cheek(y+2.189)
 g.face(front,C.rock,C.stone)
 g.face([back[0],...back.slice(1).reverse()],C.rock,C.stone)
 g.loft(back,front,C.rock,C.stone,false)
 moulding(g,hood,y+.03,.59,.45,trim)
 moulding(g,hood,y-.412,.114,.12,gold,false,'Metal')
 for(let i=0;i<hood.length-1;i++){
  const q=(k,v)=>[hood[k][0],v,hood[k][1]+.23]
  g.face([q(i,y-.39),q(i+1,y-.39),q(i+1,.12),q(i,.12)],C.tile,C.roof)
 }
 const z=H+1.46
 g.hoop([0,y-.13,z],1.1,.172,[1,0,0],[0,0,1],trim,'Stone',24)
 g.hoop([0,y-.24,z],.9,.077,[1,0,0],[0,0,1],gold)
 g.face(Array.from({length:32},(_,j)=>[.93*cos(j*PI/16),y-.15,z+.93*sin(j*PI/16)]),'Pigment',C.cloth)
 g.star(0,y-.32,z,.782)
 g.hoop([0,y-.306,z],1.16,.031,[1,0,0],[0,0,1],gold,'Metal',24)
 for(let i=0;i<8;i++){
  const a=i*PI/4+PI/8
  g.star(1.055*cos(a),y-.312,z+1.055*sin(a),.087)
 }
 g.drum(0,y-.17,h+.23,.171,.065,.372,trim,'Stone',8)
 g.jewel(0,y-.17,h+.763,.219)
 for(const sign of [-1,1]){
  // On wider, repainted gates the towers still carry the swept hood.
  const x=sign*Math.min(width*.433,5.53),v=-1.67,R=1.68
  g.band(x,v,-.29,R+.3,1.17,trim,'Stone',16)
  g.drum(x,v,.88,R+.3,R,.43,trim,'Stone',16)
  g.band(x,v,1.31,R,H*2-1.94,C.stone,C.rock,16)
  g.band(x,v,1.268,R+.074,.105,gold,'Metal',16)
  niche(g,K,x,v-R,H)
  for(const a of [H-.06,H*2-.63]){
   g.drum(x,v,a,R+.02,R+.17,.213,trim,'Stone',16)
   g.band(x,v,a+.213,R+.17,.117,gold,'Metal',16)
  }
  g.drum(x,v,2*H-.30,R+.141,R+.234,.202,trim,'Stone',16)
  g.banner(x,v-R-.126,H*1.73,1.45,H*.69)
  for(const hand of [-1,1]){
   const u=x+hand*1.17
   g.band(u,v-1.174,1.024,.175,2.03*H-1.46,trim,'Stone',8)
   for(const foot of [1.27,H+.257,2.03*H-.612]){
    g.drum(u,v-1.174,foot,.233,.266,.128,trim,'Stone',8)
    g.band(u,v-1.174,foot+.128,.266,.048,gold,'Metal',8)
   }
   pinnacle(g,K,u,v-1.174,H*2.03,.398,2.08)
  }
  pinnacle(g,K,x,v,2*H+.39,2.26,H*1.58,true)
 }
}
// Frame the real rose in two orders. Keep the sill, glass, door and
// porches generated by the wall run. The tympanum sits above the glass.
function westwork(g,K,width,H){
 const {gold,trim,C}=K
 const z=H-Math.min(5,(H-6.6)/2)
 for(const [r,dy,w,color] of [[4.53,-.17,.38,trim],[4.8,-.23,.131,gold]]){
  const path=[[ -r,5.42],...arch(0,z,r,H-z+.63),[r,5.42]]
  moulding(g,path,dy,w,.49,color,false,color===gold?'Metal':'Stone')
 }
 for(const sign of [-1,1]){
  const x=sign*5.21
  g.band(x,-.878,.19,.27,H-.61,trim,'Stone',8)
  for(const a of [1.62,5.6,z,H-.99])g.drum(x,-.878,a,.332,.406,.268,gold,'Metal',8)
  if(width>=18){
   const u=sign*(width/2-.56)
   for(const [d,b,h] of [[2.56,.12,2.5],[2.08,2.62,4.36],[1.53,6.98,H-7.47]]){
    g.box(u,-d*.48,b,1.29,d,h,C.stone,C.rock)
    g.box(u,-d*.49,b+h-.17,1.5,d+.29,.23,trim)
   }
   g.banner(u,-2.25,6.72,1.13,3.92)
   pinnacle(g,K,u,-1.07,H-.036,1.017,H*.317,true)
  }
 }
}
function stoneGable(g,P,top,L,peak,verge,front){
 const {trim,cloth}=require('./college.cjs').palettes[verge.stone]
 const gold=verge.stone==='ashlar'?'ad9e8c':'ffbd50'
 // The courses and projecting coping follow the same metre samples as
 // the main roof. Draw the blind arcade only under clear headroom.
 const project=path=>path.map(p=>P(...p))
 const local={loft:(a,b,...r)=>g.loft(project(a),project(b),...r),face:(a,...r)=>g.face(project(a),...r)}
 for(let j=0;j<L;j++){
  const section=u=>[[u,-.28,top(u)-.53],[u,.22,top(u)-.53],[u,.22,top(u)-.061],[u,-.28,top(u)-.061]]
  local.loft(section(j),section(j+1),'Stone',trim,false)
 }
 if(front&&top(peak)>4.8){
  require('./hall-front.cjs').gable(local,require('./college.cjs').palettes[verge.stone],top,L,peak,verge.hallGable==='lancets'?'lancets':front)
  return
 }
 const step=Math.min(2.05,L/6)
 for(let j=-Math.floor(peak/step);j<=(L-peak)/step;j++){
  const u=peak+j*step,w=.343*step
  if(u-w<.1||u+w>L-.1)continue
  const h=Math.min(top(u-w),top(u+w))-.94
  if(h<3.08)continue
  const path=[[u-w,1.37],...arch(u,h-1.24,w,1.24,12),[u+w,1.37]]
  local.face(path.map(([x,z])=>[x,-.111,z]).reverse(),'Pigment',j===0?cloth:'695245')
  moulding(local,path,-.083,.212,.173,trim)
  moulding(local,path,-.25,.063,.055,gold,false,'Metal')
  foil(local,u,-.16,h-1.347,w*.71,trim)
  // Narrow paired lancets with a little quatrefoil in the spandrel.
  if(h>4.3){
   const shoulder=h-2.38
   for(const s of [-1,1]){
    const a=u+s*w*.48,r=w*.397
    const light=[[a-r,1.49],...arch(a,shoulder,r,.47,10),[a+r,1.49]]
    local.face(light.map(([x,z])=>[x,-.128,z]).reverse(),'Pigment',j?'38465e':cloth)
    moulding(local,light,-.13,.092,.086,trim)
   }
   const p=(t,r)=>P(u+r*Math.cos(t),-.178,shoulder-.71+r*Math.sin(t))
   for(let k=0;k<16;k++){
    const tick=i=>p(i*Math.PI/8,(i%2?.118:i%4?.28:.47))
    g.face([P(u,-.23,shoulder-.71),tick(k),tick(k+1)],'Metal',k%2?gold:'ffe495')
   }
  }
  for(const s of [-1,1])g.bar(P(u+s*w,-.217,1.31),P(u+s*w,-.217,h-1.23),.16,.19,trim,'Stone')
 }
}
module.exports={gatefront,westwork,stoneGable,pinnacle}
