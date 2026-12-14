// Starfall joinery. A bay is two metres wide. Its exterior faces local -Y.
const {arc,steps,section,sweep,beam,pin,post}=require('./timber.cjs')
const {ivy}=require('./dress.cjs')
const tau=2*Math.PI

// Ordered counterclockwise contours, viewed from the street. Connect each
// sampled point to the SAME station on the reveal, casing and plaster.
function windowBay(g,r,ends){
 const round=r.windowShape==='round',stone=r.masonry==='dressed'
 const z=round?1.63:1.785,R=round?.537:.493
 const [l,h]=ends.map(e=>1-Math.max(.008,e.postWidth/200-Math.abs(e.postBend)*.01-.001))
 const count=round?32:16
 const contour=d=>{
  const a=steps(count,t=>[1+Math.cos(t*(round?tau:Math.PI))*(R+d),z+Math.sin(t*(round?tau:Math.PI))*(R+d)])
  if(round)a.pop()
  else a.push([1-R-d,.995-d],[1+R+d,.995-d])
  return a
 }
 const inner=contour(0),arr=contour(.048),edge=contour(.148)
 const outside=edge.map((_,i)=>{
  // Four matching corner stations keep every wall strip convex even at
  // the extremes of post width and bow.
  if(i<=4)return [1+h,z+(2.8-z)*i/4]
  if(i<=12)return [1+h-(l+h)*(i-4)/8,2.8]
  if(i<=16)return [1-l,2.8-(2.8-z)*(i-12)/4]
  if(!round)return [i===17?1-l:1+h,0]
  if(i<=21)return [1-l,z*(21-i)/5]
  if(i<=27)return [1-l+(l+h)*(i-21)/6,0]
  return [1+h,z*(i-27)/5]
 })
 const at=([x,z],y)=>[x,y,z]
 const strip=(a,b,back,front,mat,tint)=>{
  let run=0
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length
   const q=[a[i],b[i],b[j],a[j]]
   const color=typeof tint==='function'?tint(i):tint
   const face=typeof front==='function'?front(i):front
   // The adjoining sectors share their radial edges. Only expose the
   // return where one wedge stands proud of the next.
   const A=q.map(p=>at(p,back)),B=q.map(p=>at(p,face))
   // Unroll each rail along its path. The jamb, arch and sill use a
   // single running measure rather than a fresh axis at each wedge.
   const len=Math.hypot(a[i][0]-a[j][0],a[i][1]-a[j][1])
   const size=Math.hypot(a[i][0]-b[i][0],a[i][1]-b[i][1])
   const uv=mat==='Oak'?[[0,run],[size/.75,run],[size/.75,run+len/2],[0,run+len/2]]:undefined
   g.face(A.slice().reverse(),mat,color,uv?.slice().reverse())
   g.face(B,mat,color,uv)
   const reveal=(u,v,out)=>{
    const lane=[A[u],A[v],B[v],B[u]]
    g.face(lane,mat,color,uv&&lane.map(([x,y],k)=>[y/.75,run+((k===1||k===2)===out?len/2:0)]))
   }
   reveal(1,2,true)
   reveal(3,0,false)
   run+=len/2
   if(typeof front==='function'){
    const prev=front((i+a.length-1)%a.length)
    if(prev>face)g.face([at(q[0],prev),at(q[1],prev),B[1],B[0]],mat,color)
    if(front(j)>face)g.face([at(q[2],front(j)),at(q[3],front(j)),B[3],B[2]],mat,color)
   }
  }
 }
 strip(edge,outside,.074,-.074,'Plaster','ffe4bb')
 strip(arr,edge,.118,i=>stone?i%8===0?-.203:-.167:-.157,stone?'Stone':'Oak',i=>stone?['f3cf96','dfc8af','f3dfbb','cbb39d'][i%4]:'d79b61')
 strip(inner,arr,.133,-.189,'Oak','fac571')
 // Raised moulding follows the light all the way through the wall.
 if(r.glazing!=='open'){
  const {paneFace}=require('./glass.cjs')
  paneFace(g,inner.map(p=>at(p,-.048)),r.glazing)
 }
 const stud=(x,z,u,w,d=.05,depth=.062)=>{
  const steep=Math.abs(z-w)>.96*Math.hypot(x-u,z-w)
  g.bar([x,-.048,z],[u,-.048,w],steep?d:depth,steep?depth:d,'7b4a34')
 }
 if(round){
  const pt=(i,a)=>[1+Math.cos(i*tau/8)*a,z+Math.sin(i*tau/8)*a]
  for(let i=0;i<8;i++){
   stud(...pt(i,.217),...pt(i,R+.012),i%2?.031:.062)
   stud(...pt(i,.217),...pt(i+1,.217),.044)
  }
  for(const i of [0,8,16]){
   const p=contour(.096)[i]
   pin(g,p[0],stone?-.203:-.158,p[1],.048)
  }
 }else{
  stud(1,.985,1,z+R+.015,.069,.082)
  for(const s of [-1,1]){
   const x=1+s*R*.70
   const t=1+s*.026
   stud(t,z,1+s*(R+.01),z,.068,.072)
   stud(t,z+.027,x,z+R*.72,.036,.052)
   stud(t,1.401,1+s*R,1.786,.032,.052)
   stud(t,1.359,1+s*R,.992,.032,.052)
  }
 }
 // The upper arris always tucks just under the lowest stone. Keep
 // the bottom of the roundel clear of the sill even at negative camber.
 const bottom=round?z-R-.148:.995-.148
 const b=bottom-.049+(round?Math.min(0,r.beamBend*.006):.002)

 beam(g,.244,1.756,-.074,b-.075,b+.049,.472,r.beamBend*.006,.75,'eca05d',round?'free':'wall')
 for(const s of [-1,1]){
  const x=1+s*.517
  g.bar([x,-.062,b-.27],[x,-.247,b-.035],.131,.147,'bb704a')
  pin(g,x,-.312,b-.02,.039)
 }
 g.bar([1-l,0,2.699],[1+h,0,2.699],.201,.201,'b8744d')
}

// A tapered, chamfered ridge beam. The end grain carries a recessed
// eight-point compass with an alternating gold and enamel relief.
function carvedEnd(g,origin,dx,dy,size=1,bound=true){
 const P=(s,u,v)=>[origin[0]+size*(dx*s-dy*u),origin[1]+size*(dy*s+dx*u),origin[2]+v*size]
 const ring=(s,w,h,z)=>section(w,h,.062).map(([u,v])=>P(s,u,v+z))
 sweep(g,[ring(-.37,.158,.135,-.102),ring(.056,.194,.185,-.025),ring(.31,.233,.236,.08),ring(.38,.209,.212,.092)],'d69a66','Oak',true)
 if(bound)sweep(g,[ring(.084,.213,.206,-.01),ring(.161,.223,.222,.027)],'684553','Metal')
 compass(g,P(.38,0,.09),dx,dy,size)
}
// Decoration is local to the actual sawn face, including a tilted ridge.
function compass(g,origin,dx,dy,size){
 const P=(s,u,v)=>[origin[0]+size*(dx*s-dy*u),origin[1]+size*(dy*s+dx*u),origin[2]+v*size]
 const wheel=(s,w)=>steps(8,k=>P(s,w*Math.cos(k*tau),w*Math.sin(k*tau))).slice(1)
 g.loft(wheel(-.005,.181),wheel(.02,.162),'Metal','62354a')
 for(let j=0;j<8;j++){
  const point=(i,r,d)=>P(d,r*Math.cos(tau*i/8),r*Math.sin(tau*i/8))
  const rim=[point(j-.5,.058,.022),point(j,j%2?.098:.155,.022),point(j+.5,.058,.022)]
  for(let i=0;i<2;i++)g.face([P(.065,0,0),rim[i],rim[i+1]],'Metal',i?'ffc764':'db873c')
 }
}

// Single bay porch and wall-mounted hood. A round entrance uses a wider
// hood. Keep the peak below the upper rim and the landing unobstructed.
function porch(g,r,wide){
 const c=wide?2:1,w=wide?1.73:.99,full=r.porch==='gable',front=full?-1.458:-.822
 const p=full?-1.253:-.55
 for(const s of [-1,1]){
  const x=c+s*(w-.183)
  if(full){
   const base=(z,a)=>section(a,a,.039).map(([u,v])=>[x+u,p+v,z])
   sweep(g,[base(-.316,.188),base(.13,.18),base(.206,.128)],'dcbf95','Stone')
   post(g,{...r,postBend:-s*3,timberVariation:82},s,x,p,.186,2.334,.191)
  }
  g.bar([x,0,2.31],[x,front,2.31],.172,.156,'c18449')
  g.bar([x,-.062,1.774],[x,full?-.72:p,2.311],.129,.117,'ad663b')
  for(let i=0;i<7;i++){
   const point=(t,y,d)=>[c+s*w*t,y,2.771-.326*t-.071*arc(t)+d]
   const t=i/7,k=(i+1)/7
   const panel=h=>[point(t,front,h),point(k,front,h),point(k,-.029,h),point(t,-.029,h)]
   const ring=h=>s===1?panel(h):panel(h).reverse()
   g.loft(ring(-.102),ring(0),'Oak','af7046',false)
   g.face(ring(-.102).reverse(),'Oak','c38256')
   const q=ring(0)
   g.face(q,'Slates','93accc',q.map(([x,y])=>[y/1.65,-Math.abs(x-c)/1.72]))
  }
  const rake=steps(7,t=>section(.084,.089).map(([u,v])=>[c+s*w*t,front+u,2.71-.326*t-.071*arc(t)+v]))
  sweep(g,s===1?rake:rake.reverse(),'dc9452','Oak',true)
  if(r.dressing==='ivy')ivy(g,x,front-.115,2.39,.53+s*.14,s)
 }
 beam(g,c-w,c+w,front+.04,2.211,2.389,.194,-.149,.63,'ebb063','free')
 for(const s of [-1,1])pin(g,c+s*(w-.18),front-.057,2.39,.045)
 if(r.carving==='compass')carvedEnd(g,[c,front,2.699],0,-1,.628)
 else g.bar([c,front-.126,2.719],[c,-.029,2.719],.137,.162,'dc9558')
}
module.exports={windowBay,carvedEnd,compass,porch}
