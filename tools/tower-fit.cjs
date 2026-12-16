// Reserve the largest uninterrupted stair hall on the highest deck.
// Full-height squares are found in grid space. The same centre anchors
// courtyard links, furniture, the deck openings and the crown.
const {outline,towerSide,gallerySide}=require('./tower-profile.cjs')
const dot=(p,v)=>p[0]*v[0]+p[1]*v[1]
const plus=(p,v,d)=>p.map((x,k)=>x+v[k]*d)
const axis=[[0,-1],[1,0],[0,1],[-1,0]]
const perp=([x,y])=>[-y,x]
const epsilon=1e-6
function findCore(r,levels){
 const {type}=r
 if(!r.stone||['plain','hall'].includes(type)||r.floors<2||r.storeyHeight!==5||r.stair!=='auto'||
   r.loft||r.bend||r.jetty||r.jetties.length||r.turrets.length||r.hearths.length||r.bridges.length||
   [...r.dormers,...r.gables].some(p=>levels.at(-1).rows[p?.[1]]?.[p?.[0]]==='#')||
   r.doorStyles.some(d=>d?.[3]==='round'))return
 const N=['gate','keep'].includes(type)?0:outline(r,1).N
 // Retain the old terrace for compact observatories unless the designer
 // has chosen a tower outline or a new crown. A smaller core can carry a
 // dome while preserving its rooms and stair cut below the clock threshold.
 const legacy=type==='orrery'&&r.towerShape==='auto'&&(!r.crownStyle||r.crownStyle==='classic')
 const min=type==='keep'?10:legacy?9:6
 const {cells,rows}=levels.at(-1),nx=rows[0].length,ny=rows.length
 const total=Array.from({length:ny+1},()=>Array(nx+1).fill(0))
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)
  total[j+1][i+1]=total[j][i+1]+total[j+1][i]-total[j][i]+Number(rows[j][i]==='#')
 for(let R=Math.min(12,nx,ny,Math.floor(Math.sqrt(cells.length+4)));R>=min;R--){
  let best
  for(let j=0;j+R<=ny;j++)for(let i=0;i+R<=nx;i++){
   const count=total[j+R][i+R]-total[j][i+R]-total[j+R][i]+total[j][i]
   const missing=R*R-count
   if(missing){
    // Ignore empty square corners outside the clear room. At the smallest
    // octagon a sliver of the external masonry still crosses the corner.
    if(N<8||missing>4||r.towerShape==='chamfer')continue
    const corners=[[i,j],[i+R-1,j],[i,j+R-1],[i+R-1,j+R-1]]
    if(corners.filter(([x,y])=>levels[0].rows[y][x]==='.').length!==missing)continue
   }
   const at=[2*i+R,-2*j-R]
   const score=missing*100+Math.hypot(at[0]-nx,at[1]+ny)
   if(best&&best.score<=score)continue
   best={at,half:[R,R],R,N,score,i,j,missing}
  }
  if(best){
   if(N){
    Object.assign(best,outline(r,R))
    best.turret=towerSide(r,best)
    best.gallery=gallerySide(r,best)
   }
   return best
  }
 }
}

// Cut a wing mouth in the polygon. Cast the two grid endpoints from
// the centre to the outline. Split at every corner crossed on the way,
// so the filler flagstones meet the actual sides of both slabs.
function facets(core){
 const {N,polygon,distances}=core
 return Array.from({length:N},(_,i)=>{
  const a=i*2*Math.PI/N,v=[Math.sin(a),-Math.cos(a)],u=perp(v)
  const h=dot(polygon[i],u)
  return {i,v,u,h,d:distances[i],open:[],paint:[]}
 })
}
function shoulder(out,core,level,f,faces,above){
 // The fitter can request the openings alone, before assembly.
 const {R,at}=core,{K,put,deck}=out||{}
 const patch=(name,x,y,a,make)=>put(f,name,x,y,5*f,a,()=>K.shape(make))
 const project=p=>{
  const m=Math.max(...faces.map(({v,d})=>dot(p,v)/d))
  return p.map(t=>t/m)
 }
 const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<epsilon
 for(const v of axis){
  const u=perp(v),point=t=>plus(plus([0,0],v,R),u,t)
  const occupied=(t,deck=level)=>{
   const [x,y]=plus(point(t),v,1)
   return deck.rows[(-at[1]-y-1)/2]?.[(at[0]+x-1)/2]==='#'
  }
  const joints=core.polygon
   .filter(p=>dot(p,v)>Math.abs(dot(p,u))+epsilon).map(p=>R*dot(p,u)/dot(p,v))
  for(let j=-R;j<R;j+=2){
   if(!occupied(j+1))continue
   const breaks=[j,...joints.filter(t=>t>j+epsilon&&t<j+2-epsilon),j+2].sort((a,b)=>a-b)
   for(let k=1;k<breaks.length;k++){
    const a=point(breaks[k-1]),b=point(breaks[k]),l=project(a),r=project(b)
    const face=faces.find(({v,d})=>Math.min(dot(l,v),dot(r,v))>d-epsilon)
    face.open.push([dot(l,face.u),dot(r,face.u)])
    if(!out)continue
    const poly=[a,b]
    if(!near(b,r))poly.push(r)
    if(!near(a,l))poly.push(l)
    if(poly.length>2){
     const center=a.map((p,k)=>p*.5+b[k]*.5)
     const local=poly.map(p=>plus(p,center,-1))
     const cap=!above||!occupied(j+1,above)
     patch('Spandrel@'+[cap,...local.flat()],...center,0,g=>{
      const ring=z=>local.map(p=>[...p,z])
      g.loft(ring(-.31),ring(0),'Flags','ffeacc')
      // Close the soffit only where there is no upper deck.
      if(cap)g.loft(ring(4.69),ring(5.05),'Stone',K.trim)
     })
     deck([0,0],[R,R],f,false,poly)
    }
   }
   if(!out)continue
   for(const s of [-1,1]){
    if(Math.abs(j+1+2*s)<R&&occupied(j+1+2*s))continue
    const p=point(j+1+s),q=project(p)
    if(near(p,q))continue
    const [dx,dy]=plus(q,p,-1),length=Math.hypot(dx,dy)
    patch('Return@'+length,...plus(p,[dx,dy],.5),Math.atan2(dy,dx)*180/Math.PI,g=>{
     g.wall([[-length/2,0],[length/2,0],[length/2,5],[-length/2,5]],-.19,.38)
     g.box(0,0,4.62,length,.5,.36,K.trim)
    })
   }
  }
 }
}

// A manual placement replaces only its nearest face. A normal two-metre
// bay is given a rigid transform in plan.cjs. No scaled doors or glazing.
function mapBays(core,edges,faces,grouped){
 for(const e of edges){
  grouped.add(e)
  const p=e.a.map((v,k)=>(v+e.b[k])/2-core.at[k])
  const face=faces.reduce((a,b)=>dot(p,b.v)/b.d>dot(p,a.v)/a.d?b:a)
  if(e.portal||e.abut){
   const link=faces[e.rot*faces.length/360]
   if(e.portal)link.portal=true
   if(e.abut)link.blocked=true
  }else if(e.authored)face.paint.push(e)
 }
}
function customFace(out,core,face,f,grouped,recipe){
 const {v,u,h,i,open,paint,portal}=face
 if(!open.length&&!paint.length)return false
 const {K,put}=out,a=i*360/core.N,z=f*5
 const at=t=>plus(plus([0,0],v,face.d),u,t)
 const cuts=open.sort((a,b)=>a[0]-b[0])
 const pieces=[]
 let lo=-h
 for(const [l,r] of cuts){
  if(l>lo+epsilon)pieces.push([lo,l])
  lo=Math.max(lo,r)
 }
 if(h>lo+epsilon)pieces.push([lo,h])
 const panels=[]
 const panel=(l,r)=>{
  if(r-l<epsilon)return
  panels.push([l,r])
 }
 if(portal&&!open.length){
  if(paint.length)throw Error('This tower face contains a linked arch. Paint the next face.')
  put(f,'Transept@tower'+h,...at(0),z,a,()=>K.shape(g=>g.lancet(0,0,0,2*h,5,1.04,0,1.39)))
  return true
 }
 const station=e=>dot(e.a.map((x,k)=>(x+e.b[k])/2-core.at[k]),u)
 paint.sort((e,b)=>station(e)-station(b))
 for(const [l,r] of pieces){
  const n=Math.min(paint.length,Math.floor((r-l+epsilon)/2))
  if(!n){panel(l,r);continue}
  let x=(l+r)/2-n
  panel(l,x)
  for(const e of paint.splice(0,n)){
   const kind=e.kind
   if(kind==='wall')panel(x,x+2)
   else if(kind==='door'&&!e.style||kind==='window'&&recipe.windowShape==='lancet'){
    const light=kind==='window'
    put(f,light?'Lancet@tower':'Transept@tower',...at(x+1),z,a,()=>K.shape(g=>{
     g.lancet(0,0,0,2,5,light?.5:.667,light?.91:0,1.22,light)
    }))
   }else{
    const loc=t=>plus(core.at,at(t),1)
    e.projected={a:loc(x),b:loc(x+2),rot:a}
    grouped.delete(e)
   }
   x+=2
  }
  panel(x,r)
 }
 if(paint.length)throw Error('This tower face is full. Remove a bay here or paint the next face.')
 for(const [l,r] of panels){
  const d=(r-l)/2
  put(f,'Ashlar@facet'+d,...at(l+d),z,a,()=>K.shape(g=>{
   g.wall([[-d,0],[d,0],[d,5],[-d,5]],0,.44)
   // Wrap the exposed jamb in a projecting plinth. Flush end caps
   // would put two different stone finishes on the same surface.
   g.box(0,.125,.01,2*d+.056,.77,.42,K.trim)
  }))
 }
 put(f,'Lintel@'+[h,core.N],...at(0),z,a,()=>K.shape(g=>require('./tower-work.cjs').cap(g,K,2*h,core.N)))
 return true
}
module.exports={findCore,facets,shoulder,mapBays,customFace}
