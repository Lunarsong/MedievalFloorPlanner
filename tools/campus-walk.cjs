// Cache horizontal slices of each mesh once per local height. A slice only
// takes its final position after instancing. No second floor plan to maintain.
const {world,local}=require('./campus-stair.cjs')
const projects=key=>/^(Rose|Buttress|Gatefront|CourtVault)@/.test(key)
function clearance(plan,surfaces){
 const sections=new Map(),floors=new Map()
 function slice(name,h){
  const key=name+':'+h
  if(sections.has(key))return sections.get(key)
  const {verts,faces}=surfaces[name],segments=[]
  for(const f of faces){
   let start
   for(let i=0;i<3;i++){
    const a=verts[f[i]],b=verts[f[(i+1)%3]]
    if((a[2]>h)===(b[2]>h))continue
    const t=(h-a[2])/(b[2]-a[2]),p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
    if(start)segments.push([start,p])
    else start=p
   }
  }
  sections.set(key,segments)
  return segments
 }
 const bin=(x,y)=>Math.floor(x/6)*1024+Math.floor(y/6)
 function floor(index){
  if(floors.has(index))return floors.get(index)
  const buckets=new Map()
  for(const [layer,name,x,y,z,a] of plan){
   if((name.includes('@site')&&!projects(name))||layer==='Roof'||name.startsWith('Stair@')||name.startsWith('Landing@')||name==='Cliff'||name==='Processional')continue
   const off=5*index-z
   if(off< -5&&!name.startsWith('Span@')||off>16)continue
   const c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180)
   for(const h of [.397,.917,1.672]){
    for(const [[u,v],[l,m]] of slice(name,off+h)){
     const X=x+u*c-v*s,Y=y+u*s+v*c,U=x+l*c-m*s,V=y+l*s+m*c
     const line=[X,Y,U-X,V-Y]
     for(let i=Math.floor((Math.min(X,U)-.26)/6);i<=Math.floor((Math.max(X,U)+.26)/6);i++)
      for(let j=Math.floor((Math.min(Y,V)-.26)/6);j<=Math.floor((Math.max(Y,V)+.26)/6);j++){
       const k=i*1024+j
       if(!buckets.has(k))buckets.set(k,[])
       buckets.get(k).push(line)
      }
    }
   }
  }
  floors.set(index,buckets)
  return buckets
 }
 return (x,y,f=0)=>{
  for(const [X,Y,u,v] of floor(f).get(bin(x,y))||[]){
   const dx=x-X,dy=y-Y,t=Math.max(0,Math.min(1,(dx*u+dy*v)/(u*u+v*v||1)))
   if((dx-u*t)**2+(dy-v*t)**2<.23**2)return false
  }
  return true
 }
}
function navigation(doc){
 const {gate,lo,hi,wells,decks,surfaces,plan,recipe}=doc
 const plots=(doc.plots||[]).map(p=>({...p,chart:require('./bend.cjs').path(p.d),nav:require('./walk.cjs').walk(p.d)}))
 const inside=(x,y)=>plots.find(({b})=>Math.abs(x-b.at[0])<=b.half[0]&&Math.abs(y-b.at[1])<=b.half[1])
 function entry(id){
  const {nav,chart,dx,dy,dz}=plots.find(p=>p.b.id===id)
  const p=nav.spawn('entry'),[x,y]=chart.map([p.x,-p.y])
  return {x:x+dx,y:y+dy,z:p.h+dz,f:0,yaw:-p.yaw,pitch:p.pitch}
 }
 const available=clearance(plan,surfaces)
 function clear(x,y,f=0){
  if(!f&&lo&&hi){
   if(!(gate&&recipe.approach!==0&&Math.abs(gate[0]-x)<3&&y>=lo[1]+2-11*(recipe.approach??4)&&y<=lo[1]+1)&&
    (x<lo[0]+.8||x>hi[0]-.8||y<lo[1]+.8||y>hi[1]-.8))return false
  }else if(!decks.some(({at,half,oct,floor,polygon})=>{
   if(floor!==f)return false
   const a=Math.abs(x-at[0]),b=Math.abs(y-at[1])
   if(polygon)return polygon.every(([u,v],i)=>{
    const [p,q]=polygon[(i+1)%polygon.length]
    return (p-u)*(y-at[1]-v)-(q-v)*(x-at[0]-u)>=-.001
   })
   return a<=half[0]+.001&&b<=half[1]+.001&&(!oct||a+b<=half[0]*Math.SQRT2)
  }))return false
  return available(x,y,f)
 }
 function nearby(x,y){
  return wells.find(s=>{
   const [u,v]=local(s,x,y)
   return u>=s.x0-.42&&u<=s.x2+.42&&v>=s.y0-.42&&v<=s.y2+.42
  })
 }
 // A site can include an empty border or a setback. The walkway
 // continues to the actual threshold inside those bounds.
 function crossing(x,y,f){
  return f>0&&decks.some(q=>!q.id&&q.floor===f&&Math.abs(q.at[0]-x)<=q.half[0]+.001&&
   Math.abs(q.at[1]-y)<=q.half[1]+.001)&&clear(x,y,f)
 }
 function can(x,y,f=0){
  const plot=inside(x,y)
  if(plot){
   const {chart,nav,dx,dy,d}=plot
   const [u,v]=chart.map([x-dx,y-dy],true),z=f*d.recipe.storeyHeight
   const h=nav.ground(u,-v,z)
   return h===null?crossing(x,y,f):Math.abs(z-h)<=(f?.01:.30)&&nav.valid(u,-v,h)
  }
  const s=nearby(x,y)
  if(s){
   const [u,v]=local(s,x,y)
   if(u>=s.x0-.29&&u<=s.x2+.29&&v>=s.y0-.29&&v<=s.y2+.29){
    if(v>=s.y0||Math.min(...[s.x0,s.x1,s.x2].map(a=>Math.abs(u-a)))<.3)return false
    if(u>s.x1?!f:f===s.levels-1)return false
   }
  }
  return clear(x,y,f)
 }
 // Walking is continuous in metres. Two sloping walking planes coincide
 // with the pitch lines across the treads. A change of lane is possible
 // on the half-landing only. Ignore any floor five metres above or below.
 function move(p,x,y){
  const old=p.z??p.f*5
  const plot=inside(x,y)
  if(plot){
   const {chart,nav,dx,dy,dz,d}=plot
   const [u,v]=chart.map([x-dx,y-dy],true)
   const h=nav.ground(u,-v,old-dz)
   if(h===null){
    if(Math.abs(old-5*p.f)>.18||!crossing(x,y,p.f))return false
    Object.assign(p,{x,y,z:p.f*5})
    return true
   }
   if(Math.abs(h+dz-old)>.24||!nav.valid(u,-v,h))return false
   Object.assign(p,{x,y,z:h+dz,f:Math.max(0,Math.round(h/d.recipe.storeyHeight))})
   return true
  }
  let z=Math.round(old/5)*5
  const s=nearby(x,y)
  if(s){
   const [u,v]=local(s,x,y)
   if(u>=s.x0-.29&&u<=s.x2+.29&&v>=s.y0&&v<=s.y2+.29){
    z=require('./campus-stair.cjs').elevation(s,u,v,old,5,s.levels)
    if(z===null)return false
   }else if(!can(x,y,z/5))return false
  }else if(!can(x,y,z/5))return false
  if(Math.abs(z-old)>.18)return false
  Object.assign(p,{x,y,z,f:Math.round(z/5)})
  return true
 }
 function station(x,y){
  return wells.find(n=>Math.hypot(n.at[0]-x,n.at[1]-y)<1.42)
 }
 function route(s,f,dir){
  if(!s||f+dir<0||f+dir>=s.levels)return []
  const {x0,x1,x2,y0,y1,y2}=s,a=(x0+x1)/2,b=(x1+x2)/2,v=y0-.83,t=(y1+y2)/2
  const pts=[[0,0],[0,v],[a,v],[a,t],[b,t],[b,v],[0,v],[0,0]]
  if(dir<0)pts.reverse()
  return pts.map(([x,y])=>world(s,x,y))
 }
 return {can,move,station,route,nearby,entry}
}
module.exports={navigation,clearance,projects}
