// One two-metre wall bay. The local origin is the centre of the outside
// threshold. X runs along the wall, Y into the room and Z up, in metres.
const {pointed,moulding}=require('./gothic.cjs')
const radius=.64,pivot=.626,depth=.253,head=2.43
const turns={CollegeLeftDoor:90,CollegeRightDoor:-90}
const timber='Chestnut',metal='Metal'
function frame(g,K,height){
 const {trim,gold,C}=K
 const rise=height-.58-head,arc=pointed(0,head,radius,rise,10)
 const rim=Array.from({length:11},(_,i)=>arc(i))
 g.lancet(0,0,0,2,height,radius,0,rise)
 // Use the same stations as the through-cut. Keep the fanlight fixed
 // above the two moving leaves and return the fillet to both jambs.
 const glass=rim.map(([x,z])=>[x,.19,z])
 g.pane(glass,true,null,1,false)
 g.box(0,.213,head-.086,1.316,.27,.142,C.edge,'Pigment')
 g.box(0,.067,head-.025,1.36,.064,.055,gold,metal)
 moulding(g,rim,.272,.092,.212,trim)
 const z=head+.372*rise,r=Math.min(.263,rise*.218)
 const line=(x,h,u,v,w)=>g.bar([x,.139,h],[u,.139,v],w,.091,C.edge,metal)
 g.hoop([0,.124,z],r,.043,[1,0,0],[0,0,1],C.edge,metal,28)
 g.hoop([0,.079,z],r-.015,.015,[1,0,0],[0,0,1],gold,metal,28)
 line(0,z+r,0,head+rise,.065)
 line(0,head,0,z-r,.065)
 g.star(0,.066,z,r*.92,true)
 for(const s of [-1,1]){
  const [u,v]=arc(s===1?8:2)
  line(s*r,z,u,v,.057)
  line(s*r,z,s*.505,head,.057)
  g.box(s*.793,.056,.01,.357,.666,.377,'e9d6b8')
  g.box(s*.793,.03,.372,.331,.63,.1,trim)
  g.box(s*.786,-.178,.46,.112,.149,head-.54,'167879','Pigment')
  g.box(s*.786,-.259,.47,.024,.029,head-.552,gold,metal)
  g.box(s*.786,-.219,head-.12,.253,.182,.154,trim)
  g.box(s*.786,-.223,head-.112,.267,.195,.026,gold,metal)
  g.box(s*.786,-.304,1.735,.143,.19,.134,C.edge,metal)
  K.lantern(g,s*.786,-.433,1.695,.184)
 }
 const arch=Array.from({length:11},(_,i)=>arc(i,.149))
 moulding(g,arch,-.184,.086,.085,C.edge)
 moulding(g,arch,-.255,.032,.036,gold,false,metal)
 g.box(0,.122,height-.26,2,.662,.231,trim)
 g.box(0,-.187,height-.19,2,.114,.067,gold,metal)
 // A shallow stone landing shares the same top on either side of the sill.
 g.box(0,-.463,-.156,1.924,2.128,.181,trim)
 g.box(0,-1.642,-.182,1.898,.246,.191,'e1d2b2')
}

function leaf(g,K,s){
 const x=s*(pivot-.007)*.5,w=pivot-.007
 const bottom=.042,h=head-bottom-.104,shade=K.C.edge
 g.box(x,0,bottom,w,.086,h,'8c5338',timber)
 for(const d of [-1,1]){
  for(const u of [.046,w-.046])g.box(s*u,d*.052,bottom,.091,.047,h,'d0915b',timber)
  for(const t of [.055,.971,h-.055])g.box(x,d*.051,bottom+t,w-.183,.042,.109,'c48b56',timber)
  for(const [base,end] of [[.138,.887],[1.056,h-.142]]){
   const rise=end-base,z=bottom+base
   for(let i=0;i<3;i++)g.box(s*(.178+.131*i),d*.048,z,.127,.022,rise,'217578','Pigment')
   const a=x-.176,b=x+.176
   const path=[[a,z+.043],[a,z+rise-.236],[x,z+rise-.042],[b,z+rise-.236],[b,z+.043]]
   moulding(g,path,d*.072+.019,.042,.038,'d59b62',true,timber)
   g.hoop([x,d*.072,z+rise*.49],.103,.011,[1,0,0],[0,0,1],K.gold,metal,16)
  }
  for(const z of [.269,1.985]){
   g.box(s*.12,d*.087,z,.236,.026,.071,shade,metal)
   for(const u of [.042,.17])g.box(s*u,d*.108,z+.017,.031,.021,.032,K.gold,metal)
  }
  const a=s*(w-.126)
  g.box(a,d*.092,1.01,.089,.059,.103,K.gold,metal)
  g.hoop([a,d*.127,1.012],.067,.014,[1,0,0],[0,0,1],K.gold,metal,20)
 }
}

function entry(out,mid,rot,H,course){
 const {K,put,deck}=out,c=Math.cos(rot*Math.PI/180),s=Math.sin(rot*Math.PI/180)
 const at=(x,y)=>[mid[0]+c*x-s*y,mid[1]+s*x+c*y]
 put(0,'CollegeEntry@'+H,...mid,0,rot,()=>K.shape(g=>frame(g,K,H)),course)
 for(const sign of [-1,1]){
  const kind=sign<0?'CollegeLeftDoor':'CollegeRightDoor'
  out.lamps.push([...at(sign*.786,-.581),1.867,'warm',5])
  put(0,kind,...at(sign*pivot,depth),0,rot,()=>K.shape(g=>leaf(g,K,-sign)))
 }
 deck(at(0,-.76),rot%180?[.76,.94]:[.94,.76],0)
}
module.exports={entry,turns}
