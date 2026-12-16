// Four intersecting barrel surfaces meet at the diagonal ribs. The
// shared transverse arch belongs to one bay only. The span walls carry
// the springers and leave the full corridor axis open underneath.
const {moulding}=require('./gothic.cjs')
const halfWalk=2.24-.425,crown=t=>4.615-1.859*t*t
function vault(g,w,wing,first,K,pier){
 const {C,gold,trim}=K,d=wing?3.35-.425:halfWalk,r=w/2
 const height=crown
 // Sweep continuous mitred ribs in each vertical plane. The vertical
 // offset of the narrow fillet follows the slope of the stone web.
 const segments=10
 function rib(x,y,u,v,drop,width,col=trim,mat='Stone'){
  const span=Math.hypot(u,v),c=u/span,s=v/span
  const path=Array.from({length:2*segments+1},(_,i)=>{
   const t=(i-segments)/segments
   return [t*span,height(t)-drop*Math.hypot(1,3.718*t/span)]
  })
  const rot=p=>p.map(([a,b,z])=>[x+c*a-s*b,y+s*a+c*b,z])
  moulding({loft:(a,b,...args)=>g.loft(rot(a),rot(b),...args),
   face:(a,...args)=>g.face(rot(a),...args)},path,width/2,width,width,col,false,mat)
 }
 for(const s of [-1,1])for(const e of [-1,1]){
  const xy=(u,v,z)=>[s*r*u,e*d*v,z]
  // Unroll both barrels from the crown and keep the same station on
  // either side of the centre line. Groins remain hard edges.
  const arc=[0,0]
  // Triangular patches, descending from each crown line to one corner.
  for(let i=0;i<segments;i++){
   const t=i/segments,u=(i+1)/segments,z=height(t),h=height(u)
   const p=xy(t,t,z),q=xy(u,u,h)
   for(const side of [0,1]){
    const end=(a,b)=>side?xy(a,1,b):xy(1,a,b)
    const verts=i===segments-1?[p,end(t,z),q]:[p,end(t,z),end(u,h),q]
    if((s*e>0)!==!!side)verts.reverse()
    const span=side?r:d,step=Math.hypot(span/segments,h-z)
    const uv=verts.map(([x,y,v])=>{
     const distance=arc[side]+(v===h?step:0)
     return side?[s*distance/3,y/3]:[x/3,e*distance/3]
    })
    const normals=verts.map(([x,y])=>side?[-3.718*x/(r*r),0,-1]:[0,-3.718*y/(d*d),-1])
    g.face(verts,'Limewash',C.tile==='Slates'?'e5d6bd':'ffe6bd',uv,normals)
    arc[side]+=step
   }
  }
  // Cross the crown in a single sweep so the ends of two half ribs
  // cannot expose coincident side faces on either side of the joint.
  if(e===1){
   rib(0,0,s*r,d,.046,.158)
   rib(0,0,s*r,d,.133,.047,gold,'Metal')
   if(s===1||first)rib(s*r,0,0,d,.077,.209)
  }
  if(s===1||first){
   if(pier){pier(s*r,e*d);continue}
   g.drum(s*r,e*d,.316,.18,.142,2.358,trim,'Stone',8)
   g.band(s*r,e*d,0,.239,.331,C.edge,'Stone',8)
   g.drum(s*r,e*d,2.389,.147,.277,.24,trim,'Stone',8)
   g.band(s*r,e*d,2.61,.277,.124,gold,'Metal',8)
  }
 }
 g.drum(0,0,4.231,.23,.432,.33,trim,'Stone',8)
 g.band(0,0,4.17,.272,.078,gold,'Metal',8)
 g.band(0,0,3.692,.037,.48,C.edge,'Metal',6)
 g.drum(0,0,3.55,.173,.061,.204,gold,'Metal',6)
 g.band(0,0,3.237,.168,.316,'ffd387','Honey',6)
 g.drum(0,0,3.069,.043,.189,.17,gold,'Metal',6)
 for(let i=0;i<6;i++){
  const x=.166*Math.cos(i*Math.PI/3),y=.166*Math.sin(i*Math.PI/3)
  g.band(x,y,3.223,.018,.349,C.edge,'Metal',4)
 }
 if(wing){
  const runner=(y,dy,z,col)=>g.face([[-r,y-dy,z],[r,y-dy,z],[r,y+dy,z],[-r,y+dy,z]],'Pigment',col)
  runner(0,.934,.01,C.cloth)
  for(const s of [-1,1]){
   runner(.841*s,.035,.013,gold)
   runner(.754*s,.013,.013,gold)
  }
 }
}
module.exports={vault,halfWalk,crown}
