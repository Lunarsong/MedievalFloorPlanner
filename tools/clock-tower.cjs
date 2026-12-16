// An octagonal lantern on the measured seat of the highest floor.
// Each dial or sound opening is one facet. Eight instances share just two
// face meshes and one clockwork mesh, independent of the rooms below.
const {moulding,pointed,foil}=require('./gothic.cjs')
const {PI,sin,cos}=Math,tau=2*PI
const styles={classic:'Classic',gothic:'Gothic',astral:'Celestial'}
const metal='Metal',stone='Stone'
const series=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const axisX=[1,0,0],up=[0,0,1]

// The lower arches are blind. The belfry above the rooms has dark,
// overlapping sound louvres rather than glazing over a masonry backing.
function niche(g,K,x,y,foot,spring,r,h,louvres){
 const {trim,gold,C}=K
 const curve=pointed(x,spring,r,h,16)
 const line=d=>[[x-r-d,foot],...series(17,i=>curve(i,d)),[x+r+d,foot]]
 const glass=line(0).reverse()
 g.prism(glass,y-.055,.124,C.edge,metal)
 if(louvres){
  const count=Math.max(3,Math.ceil((spring-foot)/.325)),H=(spring-foot)/count
  for(let j=0;j<count;j++){
   const row=(z,t)=>[-1,1].map(s=>[x+s*r,y-t,z])
   const strip=(z,t)=>[...row(z,t),...row(z,t-.058).reverse()]
   g.loft(strip(foot+j*H,.204),strip(foot+(j+1)*H,.086),'Chestnut','87603d')
  }
  g.box(x,y-.233,foot,.088,.158,spring-foot+.66*h,trim)
 }else{
  for(const s of [-1,1]){
   const inner=pointed(x+s*(r*.465+.041),spring-.032,r*.465-.041,h*.61,12)
   const path=series(13,i=>inner(i))
   const glass=[[path[0][0],foot+.19],[path[12][0],foot+.19],...path.slice().reverse()]
   g.prism(glass,y-.079,.056,C.rock==='Quarry'?'43505a':'195279','Pigment')
   const u=x+s*(r*.465+.041),v=foot+(spring-foot)*.57
   const diamond=[[u,v+.703],[u+.471,v],[u,v-.713],[u-.471,v]]
   moulding(g,diamond,y-.08,.042,.047,gold,true,metal)
   moulding(g,path,y-.064,.107,.147,trim)
  }
  g.box(x,y-.106,foot,.185,.255,spring-foot+.111,trim)
  g.box(x,y-.128,foot+(spring-foot)*.57,2*r,.092,.087,gold,metal)
  foil(g,x,y-.058,spring+.538*h,.297*r,trim)
 }
 moulding(g,line(.011),y-.021,.151,.238,trim)
 moulding(g,line(.168),y+.009,.206,.368,trim)
 moulding(g,line(.102),y-.303,.046,.099,gold,false,metal)
 g.box(x,y-.187,foot-.103,2*r+.787,.537,.172,trim)
 g.box(x,y-.189,foot-.208,2*r+.421,.477,.118,'cbb698')
 for(const s of [-1,1]){
  const u=x+s*(r+.175)
  g.band(u,y-.302,foot+.043,.128,spring-foot-.18,trim,stone,8)
  g.drum(u,y-.302,spring-.174,.137,.208,.155,trim,stone,8)
  g.band(u,y-.302,spring-.038,.21,.068,gold,metal,8)
 }
}

// Turn a flared, gilded finial from a single vertical profile.
function pinnacle(g,K,x,y,foot,s,rise){
 const {trim,gold,C}=K
 const row=(a,b,z,h,c=trim,m=stone)=>g.drum(x,y,foot+z*s,a*s,b*s,h*s,c,m,8,PI/8)
 row(.61,.815,0,.41)
 row(.845,.845,.4,.16,gold,metal)
 row(.714,.653,.53,1.48)
 row(.675,.837,1.94,.277)
 row(.869,.869,2.199,.16,gold,metal)
 row(.86,.54,2.329,.67,C.roof,C.tile)
 row(.56,.064,2.957,rise,C.roof,C.tile)
 row(.114,.161,2.91+rise,.294,gold,metal)
 row(.168,.009,3.172+rise,.716,gold,metal)
}
function lantern(g,K,astral,pitch){
 const {trim,gold,C}=K
 const bevel=1/cos(PI/8)
 const drum=(z,h,a,b,c=trim,m=stone)=>g.drum(0,0,z,a*bevel,b*bevel,h,c,m,8,PI/8)
 // Offsets overlap only on the beds. Courses and drip edges project
 // independently so the sunlight still picks them out at court level.
 drum(-.067,.354,9.16,9.47)
 drum(.271,.182,9.524,9.524,gold,metal)
 drum(.426,6.54,9,9,C.stone,C.rock)
 drum(6.692,.389,9.033,9.52)
 drum(7.055,.168,9.584,9.584,gold,metal)
 drum(7.195,.279,9.42,9.21)
 drum(7.446,7.656,9,9,C.stone,C.rock)
 drum(14.87,.298,9.017,9.405)
 drum(15.14,.202,9.427,9.427,gold,metal)
 drum(15.339,.383,9.32,9.112)
 drum(15.71,.165,9.403,9.403,gold,metal)
 const lift=pitch/47
 drum(15.859,1.73*lift,9.206,5.237,C.roof,C.tile)
 const shoulder=15.847+1.73*lift
 drum(shoulder,1.17*lift,5.319,2.46,C.roof,C.tile)
 const cap=shoulder+1.17*lift
 g.band(0,0,cap-.111,2.712,.38,trim,stone,16)
 g.drum(0,0,cap+.246,2.809,1.622,.486,gold,metal,16)
 if(astral){
  g.drum(0,0,cap+.702,1.659,.734,1.159,C.edge,metal,16)
  g.drum(0,0,cap+1.854,.968,.356,1.295,gold,metal,16)
 }else{
  g.drum(0,0,cap+.697,1.719,.189,2.793,C.roof,C.tile,8)
  g.pennant(0,0,cap+3.426,1.236)
 }
 for(let i=0;i<8;i++){
  const a=i*PI/4+PI/8,x=cos(a)*9*bevel,y=sin(a)*9*bevel
  const shaft=(z,h,a,b,c=trim,m=stone)=>g.drum(x,y,z,a,b,h,c,m,8,PI/8)
  shaft(.29,.432,.969,.842)
  shaft(.695,5.681,.706,.604)
  shaft(6.319,.625,.638,1.11)
  shaft(6.935,.345,1.134,1.134)
  shaft(7.248,.278,1.219,1.219,gold,metal)
  shaft(7.501,.453,1.04,.931)
  shaft(7.91,6.824,.816,.704)
  shaft(14.673,.56,.714,.989)
  shaft(15.22,.73,.966,.798)
  pinnacle(g,K,x,y,15.739,astral?.814:.973,(astral?1.172:2.766)*lift)
 }
}
function elevation(g,K,clock,astral){
 const {gold,trim}=K
 if(clock){
  if(astral){
   for(const s of [-1,1])niche(g,K,s*2.194,-9,.958,4.955,.449,.866,true)
   g.banner(0,-9.42,6.374,2.375,5.724,'06607e')
  }else{
   niche(g,K,0,-9,.918,3.99,1.736,2.125,false)
   for(const s of [-1,1])g.band(s*2.609,-9.064,.454,.217,6.384,trim,stone,8)
  }
 }else{
  for(const s of [-1,1]){
   niche(g,K,s*1.391,-9,8.083,12.538,.827,1.566,true)
   g.band(s*2.776,-9.075,.45,.175,6.325,trim,stone,8)
  }
  niche(g,K,0,-9,.931,4.207,1.504,1.922,!astral)
 }
 for(let i=-3;i<=3;i++){
  g.drum(i*.895,-9.167,6.39,.103,.277,.414,trim,stone,6)
  g.box(i*.895,-9.221,6.772,.467,.486,.131,gold,metal)
  const x=.907*i
  g.prism([[x-.395,15.375],[x+.395,15.375],[x,15.69]],-9.405,.341,'946b45',metal)
 }
}

function dial(g,K,astral){
 const {gold,trim,C}=K,z=11.16,y=-9.574
 const ring=(r,d,w,c=gold,m=metal)=>g.hoop([0,y-d,z],r,w,axisX,up,c,m,64)
 const p=(a,r,d,u=0)=>[r*sin(a)+u*cos(a),y-d,z+r*cos(a)-u*sin(a)]
 const plate=(r,d)=>series(64,i=>p(-tau*i/64,r,d))
 g.loft(plate(3.267,-.606),plate(3.354,-.047),stone,trim)
 g.loft(plate(3.13,-.089),plate(3.13,.013),metal,astral?'153d58':'dbc498')
 ring(3.247,.036,.136)
 ring(3.017,.039,.033,trim,stone)
 ring(2.316,.059,.054)
 ring(1.921,.063,.052)
 ring(.476,.049,.047)
 const ink=astral?'ffdd93':C.edge
 // Raised Roman numerals are strips in the tangent plane. Their height
 // and spacing follow the chapter ring, including the sloping V and X.
 for(const [i,numeral] of ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'].entries()){
  const a=i*PI/6
  let x=-[...numeral].reduce((w,c)=>w+(c==='I'?.168:.328),0)/2
  for(const c of numeral){
   const w=c==='I'?.168:.328
   const stroke=(a0,a1,d=0)=>{
    const section=t=>[[2.44,a0,-1],[2.44,a0,1],[2.881,a1,1],[2.881,a1,-1]].map(([r,u,s])=>p(a,r,t,x+u*w+.032*s))
    g.loft(section(.003-d),section(.097+d),metal,ink)
   }
   if(c==='I')stroke(.5,.5)
   else if(c==='X'){stroke(.904,.096);stroke(.096,.904,.009)}
   else{stroke(.397,.096);stroke(.603,.904)}
   x+=w
  }
  for(let j=0;j<5;j++){
   const b=a+j*PI/30
   const h=j?.019:.046,l=j?2.144:2.039
   const mark=t=>[p(b,l,t,-h),p(b,l,t,h),p(b,2.239,t,h),p(b,2.239,t,-h)]
   g.loft(mark(.008),mark(.096),metal,ink)
  }
  // Seat the inlay in the dial so the radial leaves have a return
  // in silhouette, including when viewed nearly side-on.
  const leaf=d=>[p(a,.447,d),p(a+.185,.852,d),p(a,1.876,d),p(a-.185,.852,d)]
  g.loft(leaf(.005),leaf(.043),metal,astral?'28778a':'9b774a')
 }
 for(const [a,r,d] of [[.95,2.261,.201],[-1.034,1.74,.348]]){
  g.bar(p(a,-.34,d),p(a,r-.155,d),.106,.174,astral?gold:C.edge,metal)
  g.loft(...[d-.062,d+.069].map(q=>[p(a,r-.557,q),p(a,r-.35,q,.225),p(a,r,q),p(a,r-.35,q,-.225)]),metal,astral?gold:C.edge)
 }
 g.loft(plate(.279,.004),plate(.174,.524),metal,gold)
 g.star(0,y-.522,z,.255)
 for(const s of [-1,1])for(const t of [-1,1]){
  const x=s*2.511,h=z+t*2.928
  foil(g,x,-8.984,h,.423,trim)
  g.star(x,-9.057,h,.196)
 }
}

// The ecliptic is wider than the clock but kept within the site's
// horizontal clearance. All three inclined axes pass through one centre.
function heavens(g,K,pitch){
 const {gold}=K
 const z=15.847+2.9*pitch/47+6.19
 const o=[0,0,z]
 for(const [angle,yaw,r,width] of [[.36,-.92,9.99,.238],[.954,.509,7.96,.177],[1.094,1.946,6.78,.128]]){
  const u=[cos(yaw),sin(yaw),0],v=[-sin(yaw)*cos(angle),cos(yaw)*cos(angle),sin(angle)]
  const point=(a,k=r)=>o.map((x,i)=>x+k*(cos(a)*u[i]+sin(a)*v[i]))
  g.hoop(o,r,width,u,v,gold,metal,80)
  if(r<9)continue
  g.hoop(o,r-.5,.069,u,v,'c28142',metal,80)
  for(let i=0;i<40;i++){
   const a=tau*i/40
   g.bar(point(a,r-.521),point(a,r+.265),.127,.102,'ffc55b',metal)
   if(i%5===0){
    const [x,y,h]=point(a)
    g.band(x,y,h-.265,.387,.526,gold,metal,8)
    g.jewel(x,y,h,.445)
   }
  }
 }
 // Long facets with cyan arrises keep the crystal legible in sun and dusk.
 const point=(i,r,h)=>[r*cos(i*tau/8+.142),r*sin(i*tau/8+.142),z+h]
 const tiers=[[.09,-4.58],[2.69,-.87],[2.395,.91],[.033,6.214]]
 const end=k=>series(8,i=>point(i,...tiers[k]))
 g.face(end(0).reverse(),'Pigment','095994')
 g.face(end(3),'Aether','98fbff')
 for(let i=0;i<8;i++){
  for(let j=0;j<3;j++){
   const q=k=>point(k,...tiers[j]),v=k=>point(k,...tiers[j+1])
   const tints=[['095994','2fbfed'],['157ebb','0bbac3'],['229dd9','75f9ff']]
   g.face([q(i),q(i+1),v(i+1),v(i)],'Pigment',tints[j][i%2])
   g.bar(q(i),v(i),.095,.081,'98fbff','Aether')
  }
  const [x,y,h]=point(i,...tiers[1])
  g.drum(x,y,h-.33,.125,.215,.49,gold,metal,6)
  g.drum(x,y,h+.133,.214,.01,.749,gold,metal,6)
 }
}

// A skirt transitions a clipped, square or round core to the octagonal
// lantern. Its outer edge uses the exact same vertices as the last room.
function bed(g,K,core){
 const ring=(h,d)=>core.polygon.map(([x,y])=>[(1+d/core.R)*x,(1+d/core.R)*y,h])
 g.loft(ring(-.284,.079),ring(.008,.459),stone,K.trim)
 g.loft(ring(.008,.459),ring(.144,.451),metal,K.gold)
 g.loft(ring(.144,.451),ring(.271,.222),stone,K.trim)
}

function build({K,put},r,core,R,x,y,z,pitch){
 const style=r.crownStyle||'classic',astral=style==='astral'
 const emit=(key,a,f)=>put('Roof',key,x,y,z,a,f)
 if(core&&core.shape!=='octagon')emit('Skirt@'+[core.shape,R],0,()=>K.shape(g=>bed(g,K,core)))
 if(style==='classic'){
  emit('Zenith@'+R,0,()=>K.zenith(R))
  for(const a of [0,90,180,270])emit('Clock@'+R,a,()=>K.dial(R))
  return
 }
 const add=(kind,a,fn)=>emit(kind+'@'+[style,R,pitch],a,()=>K.shape(fn,[],R/9))
 add('Zenith',0,g=>lantern(g,K,astral,pitch))
 if(astral)add('Armillary',0,g=>heavens(g,K,pitch))
 for(let i=0;i<8;i++){
  const a=i*45
  add(i%2?'Louvre':'Arcature',a,g=>elevation(g,K,i%2===0,astral))
  if(i%2===0)add('Clock',a,g=>dial(g,K,astral))
 }
}
module.exports={styles,build}
