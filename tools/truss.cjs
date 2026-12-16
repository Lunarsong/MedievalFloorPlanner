// Design a truss in the plane of an entire gable. Station is distance
// along the wall. Height is measured above its plate, depth faces inwards.
const {section,steps,sweep,arc}=require('./timber.cjs')
function trusses(g,edges,point,pos,datum,style){
 const wide=new Map(),starts=new Map(),frames=[]
 const key=(e,p)=>[e.rot,...p].join()
 for(const e of edges)if(e.gable)starts.set(key(e,e.a),e)
 for(const first of starts.values()){
  if(starts.has(key(first,first.a.map((v,k)=>2*v-first.b[k]))))continue
  const run=[]
  for(let e=first;e;e=starts.get(key(e,e.b)))run.push(e)
  const L=2*run.length
  if(L<8)continue
  const [x,y]=first.a,dx=(first.b[0]-x)/2,dy=(first.b[1]-y)/2
  const P=(u,v,h)=>[x+u*dx-v*dy,y+u*dy+v*dx,datum+h]
  const samples=Array.from({length:L+1},(_,i)=>pos(point(x+i*dx,y+i*dy))[2]-datum)
  const height=Math.max(...samples)
  if(height<Math.max(3.6,6-L*.105)||samples[0]>.01||samples[L]>.01)continue
  const peak=(samples.indexOf(height)+samples.lastIndexOf(height))/2
  // A valley or a stepped end needs separate panels on either side.
  if(samples.some((v,i)=>i&&((i<=peak&&v<samples[i-1]-.001)||(i>peak&&v>samples[i-1]+.001))))continue
  const top=u=>{
   const k=Math.min(L-1,Math.max(0,Math.floor(u)))
   return samples[k]+(u-k)*(samples[k+1]-samples[k])
  }
  if(style.verge?.stone&&style.verge.type==='hall'&&style.verge.portal==='carved'){
   for(const e of run)wide.set(e,{stone:true})
   require('./fronts.cjs').stoneGable(g,P,top,L,peak,style.verge,run.find(e=>e.hallFront)?.hallFront)
   continue
  }
  const weight=Math.min(2.75,Math.max(1.48,L/9,height/5))
  const w=Math.min(.69,(style.postWidth||23)*weight*.01)
  const brace=Math.min(w*.72,(style.studWidth||15)*weight*.01)
  const depth=Math.min(.218,.121*weight)
  const rake=Math.min(.61,.22*weight)
  for(const e of run)wide.set(e,{depth:depth+.079,rake})
  const emblem=run.some(e=>e.rose)
  const tiers=Math.max(1,Math.ceil((height-.68)/4.8))
  const bonus=emblem&&tiers>1?.25:0,step=height/(tiers+bonus),rise=i=>i?(i+bonus)*step:0
  const spacing=peak/Math.max(1,Math.round(peak/Math.min(4.25,2.4+weight*.64)))
  // Intersect the ends of both edges of a collar with the sampled rake.
  function side(h,sign){
   let a=sign<0?0:L,b=peak
   for(let j=0;j<19;j++){
    const m=(a+b)*.5
    if(top(m)>h)b=m
    else a=m
   }
   return (a+b)/2
  }
  const honey='dda268',dark='b5754b',fancy=!!style.storybook
  const peg=(u,h,d,r)=>{
   const ring=(v,k)=>steps(8,t=>P(u+r*k*Math.cos(2*Math.PI*t),v,h+r*k*Math.sin(2*Math.PI*t))).slice(1)
   g.loft(ring(-d+.025,1),ring(-d-.026,.94),'Metal','634135')
   g.loft(ring(-d-.024,.74),ring(-d-.044,.61),'Metal',fancy?'ffc660':'ce9862')
  }
  // Build each tie first. A post and its braces sample the same underside,
  // including camber. The lowest tie keeps its foot seated on the plate.
  const variation=(style.timberVariation||0)/100
  // Repeatable per member. All mating pieces sample the same bent surfaces.
  const wonk=(style.verge?.gableWonk??style.gableWonk??0)/100
  const lean=(i,j)=>wonk*Math.sin((i+1)*4.73+(j+1)*2.27+first.rot*.051)
  const girder=Math.min(.83,(style.girderWidth||24)*weight/100)
  const d=depth+.041
  const ties=Array.from({length:tiers},(_,i)=>{
   const band=girder*(i?.81:.93),base=i?rise(i)-band/2:-.013
   const x0=side(base+rake*.58,-1),x1=side(base+rake*.58,1)
   const bow=-(style.beamBend||0)*.01*Math.min(2.2,weight)
   const surfaces=x=>{
    const t=Math.max(0,Math.min(1,(x-x0)/(x1-x0)))
    const camber=arc(t)*(bow+.105*lean(i,0)+.088*wonk*Math.sin(2*Math.PI*t))
    const a=base+(i?camber:0),b=base+band+camber+variation*.053*(1-2*t)**4
    return {a,b}
   }
   const profile=(x,k)=>{
    const {a,b}=surfaces(x)
    return (a+b)/2+k*(b-a)
   }
   const rings=steps(Math.max(12,Math.ceil((x1-x0)*2)),t=>section(d,band/2,.029).map(([v,h])=>{
    const k=h/band
    let x=x0+(x1-x0)*t
    for(let j=0;j<3;j++){
     const z=profile(x,k)+rake*.57
     x=(1-t)*side(z,-1)+t*side(z,1)
    }
    return P(x,v,profile(x,k))
   }))
   sweep(g,rings,dark,'Oak',fancy)
   return {band,lower:x=>profile(x,-.5),upper:x=>profile(x,.5),middle:x=>profile(x,0)}
  })
  for(let i=0;i<tiers;i++){
   const low=rise(i),high=rise(i+1),tie=ties[i],next=ties[i+1]
   const skip=!i&&emblem,columns=[]
   frames.push({side:first.side,span:L,height,base:low,top:high,width:w,columns,emblem:skip})
   for(let j=-Math.ceil(L/spacing);j<=Math.ceil(L/spacing);j++){
    const u=peak+spacing*j,base=tie.upper(u)
    if(skip&&!j||u<=w||u>=L-w||top(u)<base+rake+.51)continue
    columns.push(u)
    const width=w*(j?.8:1),head=next&&top(u)>high+rake*.62
    const hand=Math.sign(j)||1
    const flex=(style.postBend||0)*.01*Math.min(1.8,weight)*hand
    const start=base-.04,end=head?next.lower(u)+.04:top(u)-rake*.63
    const offset=t=>arc(t)*(flex+.021*hand*variation*Math.sin(2*Math.PI*t)
     +lean(i,j)*Math.min(.16,(end-start)*.048)*(1+.41*Math.cos(Math.PI*t)))
    const half=t=>width/2*(1+(.11+variation*.24)*(2*t-1)**4)
    const rings=steps(14,t=>section(half(t),depth,.034).map(([du,v])=>{
     const x=u+du+offset(t)
     const h=Math.min(top(x)-rake*.55,head?next.lower(x)+.043:Infinity)
     const a=tie.upper(x)-.043
     return P(x,v,a+t*(h-a))
    }))
    sweep(g,rings,honey,'Oak',fancy)
    peg(u,tie.middle(u),d,Math.min(tie.band*.224,w*.128))
    if(!head)continue
    // Rotate the section from a plumb cut inside the upright to a
    // horizontal cut inside the tie. Sweeping perpendicular to the
    // curve here leaves a square corner protruding at either end.
    const foot=end-Math.min(spacing*.446,(end-base)*.67)
    const postAt=z=>u+offset(Math.max(0,Math.min(1,(z-start)/(end-start))))
    let joined=false
    for(const sign of [-1,1]){
     // Leave two distinct shoulders where adjacent knees meet the
     // same tie. At hall scale a thick brace can exceed half the gap.
     const overRose=skip&&j*sign<0
     const reach=Math.min(overRose?spacing*.695:Math.min(spacing*.415,spacing*.5-brace*.794*(1.06+variation*.09)-.018),
      sign*(side(high+rake*.77,sign)-u)-w*.54)
     if(reach<Math.max(.84,width*1.56)||end-base<1.09)continue
     const tip=u+sign*reach
     if(top(tip)<high+.04)continue
     const radius=Math.min(brace*(overRose?.94:.794),.22*reach,(end-base)*.151)
     const bend=Math.min(.79,Math.max(-.29,(fancy?.43:.16)+(style.braceBend||0)*.019+.13*lean(i,j+sign)))*(overRose?.76:1)
     const run=reach-width*.5+.061-sign*offset((foot-start)/(end-start))
     const rise=next.lower(tip)+.039-foot
     const curve=steps(14,t=>{
      const a=t-bend*t*(1-t),b=t+bend*t*(1-t)
      // A plumb-to-horizontal section loses projected width, especially
      // on a shallow arch. Compensate in the normal of the centreline.
      // Limit the seat length to leave a shoulder at either joint.
      const dx=run*(1-bend*(1-2*t)),dz=rise*(1+bend*(1-2*t))
      // Keep the long arch at full width through the middle. Ease the
      // correction out at both seats so the inside arris never turns back.
      const spread=overRose?bend*t*(1-t)*(1-(2*t-1)**4):0
      const projection=(dx*(1-b+spread)+dz*(a+spread))/Math.hypot(dx,dz)
      const half=radius*(1+(.06+variation*.09)*(2*t-1)**4)
      const cut=Math.min(half/Math.max(.29,projection),.38*reach,.45*rise)
      return section(cut,depth-.049,.028).map(([k,v])=>{
       const z=foot-sign*k
       const root=postAt(z)+sign*(width*.5-.061)
       const x=tip+k
       return P(root+(x-root)*a+k*spread,v,z+(next.lower(x)+.039-z)*b-sign*k*spread)
      })
     })
     sweep(g,curve,'c99057','Oak',fancy)
     peg(tip,next.middle(tip),d,Math.min(.071,brace*.159))
     joined=true
    }
    if(joined)peg(postAt(foot),foot,depth,Math.min(width*.13,.082))
   }
   if(skip){
    const base=tie.upper(peak),last=next?next.lower(peak):height-rake
    const space=Math.min(spacing-w*.62,(last-base)/2)
    if(space>.65)medallion(g,P,peak,(base+last)/2,space*.863,fancy)
   }
  }
 }
 return {wide,frames}
}
// A recessed enamel compass occupies a clear bay reserved by the truss.
function medallion(g,P,u,h,r,fancy){
 const at=(i,k,v)=>P(u+Math.cos(i*Math.PI/16)*k*r,v,h+Math.sin(i*Math.PI/16)*k*r)
 const ring=(k,v)=>Array.from({length:32},(_,i)=>at(i,k,v))
 for(const [a,b,tint] of [[1,.905,'95623f'],[.926,.862,'e6a945'],[.865,.79,'ffe0a0'],[.81,.76,'ab7132']])
  g.loft(ring(a,-.05),ring(b,-.19-(1-a)),'Metal',tint)
 g.loft(ring(.747,-.31),ring(.747,-.395),'Metal',fancy?'19354b':'4a3732')
 for(let i=0;i<16;i++){
  const p=j=>at(2*j,j%2?.21:j%4?.53:.752,-.414)
  g.face([P(u,-.57,h),p(i),p(i+1)],'Metal',i%2?'ffde86':'c5872c')
 }
 g.loft(ring(.128,-.52),ring(.089,-.603),fancy?'Aether':'Metal',fancy?'75ecff':'f4bd63')
}
module.exports={trusses}
