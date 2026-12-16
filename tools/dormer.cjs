// Local u measures depth from the eave, v runs along it. Clip against the two
// actual planes of a miniature gable. Each removed polygon is lifted to the
// gable. On the valley line the heights are identical, including under the deck.
const eps=1e-7,half=.73
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const orient=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
const key=a=>a.slice(0,2).map(x=>Math.round(x*1e6)).join('/')
function split(poly,plane){
 const left=[],right=[]
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],m=plane(a),n=plane(b)
  if(m>=-eps)left.push(a)
  if(m<=eps)right.push(a)
  if((m>eps&&n< -eps)||(n>eps&&m< -eps)){
   const p=lerp(a,b,m/(m-n));left.push(p);right.push(p)
  }
 }
 return [left,right]
}
function opening({origin,tangent,base,depth,limit,peak,front=.37,ratio=.229,cap=.565}){
 const [x,y]=origin,[tx,ty]=tangent
 const point=(u,v,h)=>[x+tx*v-ty*u,y+ty*v+tx*u,h]
 const u=p=>tx*(p[1]-y)-ty*(p[0]-x),v=p=>tx*(p[0]-x)+ty*(p[1]-y)
 const eave=peak-Math.min(cap,(peak-base)*ratio),pitch=(peak-eave)/half
 const roof=p=>peak-pitch*Math.abs(v(p))
 const planes=[p=>u(p)-front,p=>limit-u(p),p=>half-v(p),p=>half+v(p),p=>peak-pitch*v(p)-p[2],p=>peak+pitch*v(p)-p[2]]
 const pieces=[]
 function cut(poly){
  if(planes.some(f=>poly.every(p=>f(p)<=eps)))return [poly]
  let part=poly
  const keep=[]
  for(const f of planes){
   const [inside,outside]=split(part,f)
   if(outside.length>=3)keep.push(outside)
   if(inside.length<3)return keep
   part=inside
  }
  for(const sub of split(part,v))if(sub.length>=3)pieces.push(sub)
  return keep
 }
 return {origin,tangent,base,depth,front,peak,eave,pitch,roof,point,u,v,cut,pieces,limit}
}
// Subdivide shared edges at clip vertices, so even curved panels meet at the
// same XYZ samples. Eliminate numerical slivers before tangent generation.
function skin(tools,depth,lights,storybook=false){
 const {face,tile,bar,beam,lead,oak,loft}=tools
 const polygons=[],extra=new Map(),known=new Set()
 function add(corners,uv){
  const points=corners.map((p,i)=>[...p,...uv[i]])
  for(const p of points)known.add(key(p))
  for(let i=1;i+1<points.length;i++){
   let pieces=[[points[0],points[i],points[i+1]]]
   for(const light of lights)pieces=pieces.flatMap(poly=>light.cut(poly))
   polygons.push(...pieces)
  }
 }
 function seal(p,q,color=beam){
  const up=([x,y,z])=>[x,y,z+depth]
  face([p.slice(0,3),q.slice(0,3),up(q),up(p)],'Oak',color)
 }
 function render(){
  const work=[polygons,...lights.map(l=>l.pieces)]
  for(const set of work)for(const poly of set)for(const p of poly)if(!known.has(key(p)))extra.set(key(p),p)
  const bins=new Map()
  for(const p of extra.values()){
   const k=Math.floor(p[0])+':'+Math.floor(p[1])
   if(!bins.has(k))bins.set(k,[])
   bins.get(k).push(p)
  }
  function conform(poly){
   const out=[]
   for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length],dx=q[0]-p[0],dy=q[1]-p[1]
    const ts=[]
    if(Math.hypot(dx,dy)<eps)continue
    out.push(p)
    for(let x=Math.floor(Math.min(p[0],q[0])-eps);x<=Math.max(p[0],q[0])+eps;x++)
     for(let y=Math.floor(Math.min(p[1],q[1])-eps);y<=Math.max(p[1],q[1])+eps;y++)
      for(const r of bins.get(x+':'+y)||[]){
       if(Math.abs(orient(p,q,r))>eps*.1)continue
       const t=Math.abs(dx)>Math.abs(dy)?(r[0]-p[0])/dx:(r[1]-p[1])/dy
       if(t>eps&&t<1-eps)ts.push(t)
      }
    for(const t of ts.sort((a,b)=>a-b))out.push(lerp(p,q,t))
   }
   return out
  }
  function renderSet(set,light){
   const open=new Map()
   for(const poly of set){
    const loop=conform(poly)
    if(loop.length<3)continue
    const mid=loop[0].map((_,k)=>loop.reduce((v,p)=>v+p[k],0)/loop.length)
    const project=p=>light?[p[0],p[1],light.roof(p)]:p.slice(0,3)
    const uv=p=>light?[Math.sign(light.v(mid))*light.u(p)/2.45,-Math.abs(light.v(p))*Math.hypot(1,light.pitch)/2]:p.slice(3)
    for(let i=0;i<loop.length;i++){
     const a=loop[i],b=loop[(i+1)%loop.length]
     if(!open.delete(key(b)+'>'+key(a)))open.set(key(a)+'>'+key(b),[a,b])
     if(loop.length===3&&i!==0)continue
     const tri=[a,b,loop.length===3?loop[2]:mid]
     if(orient(...tri)<1e-10)continue
     const pts=tri.map(project),uvs=tri.map(uv)
     face(pts.map(([x,y,z])=>[x,y,z+depth]),'Slates',tile,uvs)
     face(pts.slice().reverse(),'Oak','af7b51',uvs.slice().reverse())
    }
   }
   return open
  }
  const main=renderSet(polygons)
  const views=[]
  for(const [index,l] of lights.entries()){
   const {front,peak,eave,roof,point:P,u,v}=l
   const name='Dormer'+(index+1)
   const style=l.style||{trim:'lead',trimWidth:28}
   const caps=require('./caps.cjs'),valley=caps.treatment(style,'valley')
   // Link the little segments left by clipping the main deck. Both
   // adjacent runs use the same section through a change of pitch.
   const seams=new Map()
   const seam=(a,b)=>{if(Math.hypot(a[0]-b[0],a[1]-b[1])>1e-5)seams.set(key(a),[a,b])}
   function aprons(){
    const ends=new Set(Array.from(seams.values(),([a,b])=>key(b)))
    const wood=caps.isTimber(valley),w=wood?.077:valley==='channel'?.039:.045
    for(const [k,[a,b]] of seams){
     if(ends.has(k))continue
     const pts=[a,b]
     while(seams.has(key(pts.at(-1)))&&pts.length<=seams.size)pts.push(seams.get(key(pts.at(-1)))[1])
     const rings=pts.map((p,j)=>{
      const norm=(a,b)=>{
       const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)
       return [-dy/d,dx/d]
      }
      const r=j?norm(pts[j-1],p):norm(p,pts[1]),s=j===pts.length-1?r:norm(p,pts[j+1])
      const n=r.map((v,i)=>(v+s[i])/Math.max(.71,1+r[0]*s[0]+r[1]*s[1]))
      const profile=wood?require('./timber.cjs').section(1,.66):[[-1.19,-.46],[1.19,-.46],[1.19,.45],[.93,.761],[.6,.32],[-.6,.32],[-.93,.761],[-1.19,.45]]
      return profile.map(([u,v])=>[p[0]+w*u*n[0],p[1]+w*u*n[1],p[2]+v*w])
     })
     require('./timber.cjs').sweep(tools,rings,caps.metals[valley][0],wood?'Oak':'Metal')
    }
   }
   tools.use(name)
   const open=renderSet(l.pieces,l)
   let sill=-Infinity,far=front
   const sides=[front,front]
   for(const [a,b] of open.values()){
    const A=[a[0],a[1],roof(a)],B=[b[0],b[1],roof(b)],m=lerp(a,b,.5)
    const mate=key(b)+'>'+key(a)
    if(!main.delete(mate))throw Error('Unpaired dormer edge')
    if(Math.abs(roof(m)-m[2])<eps){
     // Folded apron at the actual intersection. No closed back wall.
     const above=p=>[p[0],p[1],p[2]+depth+.014]
     seam(above(A),above(B))
     far=Math.max(far,u(a),u(b))
     continue
    }
    if(Math.abs(u(m)-l.limit)<eps)throw Error('Dormer crosses a ridge. Reduce the ridge drop or move this window.')
    seal(b,a);seal(A,B,oak)
    if(Math.abs(u(m)-front)<eps){sill=Math.max(sill,a[2],b[2]);continue}
    const sign=Math.sign(v(m)),side=sign>0?1:0
    sides[side]=Math.max(sides[side],u(a),u(b))
    const poly=[a.slice(0,3),b.slice(0,3)]
    if(B[2]-b[2]>eps)poly.push(B)
    if(A[2]-a[2]>eps)poly.push(A)
    // The cheek has a room-facing liner and a cut lower edge. Its plaster
    // ends where the main roof actually meets the small eave.
    const offset=(p,s,h=0)=>P(u(p),v(p)+sign*s,p[2]+h)
    face(poly,'Plaster','ffe4b7')
    face(poly.map(p=>offset(p,-.083)).reverse(),'Plaster','edc99d')
    bar(offset(a,-.045),offset(b,-.045),.137,.115,beam)
    seam(offset(a,.039,depth+.017),offset(b,.039,depth+.017))
   }
   if(!Number.isFinite(sill)||far<=front)throw Error('No clear dormer opening')
   aprons()
   const frame=P.bind(null,front),ledge=sill+depth+.05
   if(eave-ledge<.235)throw Error('Dormer headroom too low. Raise the roof pitch.')
   for(const [a,b] of open.values()){
    const m=lerp(a,b,.5)
    if(Math.abs(u(m)-front)<eps){
     const A=a.slice(0,3),B=b.slice(0,3)
     const apron=[A,B,frame(v(b),ledge),frame(v(a),ledge)]
     face(apron,'Oak',oak);face(apron.map(p=>P(front+.09,v(p),p[2])).reverse(),'Oak',beam)
    }
   }
   const tri=[frame(-half,eave-.015),frame(half,eave-.015),frame(0,peak)]
   loft(tri.map(p=>P(front+.102,v(p),p[2])),tri,'Plaster','f3d49f')
   for(const s of [-1,1]){
    const t=s*(half-.038),end=sides[s>0?1:0]
    bar(frame(t,sill),frame(t,eave+.028),.134,.154,oak)
    bar(P(front-.112,s*half,eave+.018),P(end,s*half,eave+.018),.134,.134,oak)
    if(!storybook)bar(P(front-.076,s*.801,eave-.041),P(front-.076,0,peak+.026),.144,.162,oak)
    const lip=(a,b,fascia=true)=>{
     const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)
     if(d>.01)caps.edging(tools,a,b,[-dy/d,dx/d],style,.708,undefined,fascia)
    }
    lip(P(front-.133,s*.855,eave+depth-.023),P(front-.133,0,peak+depth-.007),!storybook)
    lip(P(front-.133,s*.73,eave+depth-.014),P(end,s*.73,eave+depth-.014))
   }
   const capA=P(front-.133,0,peak+depth+.004),capB=P(far,0,peak+depth+.004)
   caps.run(tools,[capA,capB],l.tangent.map(x=>-x),'ridge',
    {...style,trimWidth:(style.trimWidth||28)*.77,trimBow:(style.trimBow||0)*.48},
    (t,s,d)=>-Math.abs(d)*l.pitch,undefined,true,[true,false])
   bar(frame(0,eave),frame(0,peak),.108,.116)
   bar(frame(-.81,ledge),frame(.81,ledge),.288,.107)
   bar(frame(-.795,eave-.028),frame(.795,eave-.028),.177,.119)
   if(storybook){
    // Keep all trim outside the opening and behind the swinging leaves.
    const {steps,arc,sweep,section}=require('./timber.cjs')
    const moulding=(z,deep,tall,mid,curve,col)=>sweep(tools,steps(8,k=>
     section(deep,tall).map(([d,h])=>P(mid+d,1.83*(k-.5),z+h+curve*arc(k)))),col,'Oak',true)
    moulding(ledge-.08,.146,.092,front-.115,-.079,'f9c071')
    for(const s of [-1,1]){
     const x=s*.495
     bar(P(front-.028,x,ledge-.287),P(front-.213,x,ledge-.164),.116,.145,'c1905e')
     bar(P(front-.27,s*.78,ledge-.127),P(front-.306,s*.78,ledge-.127),.058,.058,'583744','Metal')
     // House both rakes in one projecting, bevelled ridge end.
     const rake=steps(7,k=>{
      const z=peak+.033-(peak-eave+.043)*k-.011*arc(k)
      return section(.107,.137,.024).map(([u,v])=>P(front-.103+u,s*.846*k,z+v))
     })
     sweep(tools,s<0?rake.reverse():rake,'e8ae66','Oak',true)
     const point=(d,r)=>steps(8,k=>P(front-d,s*.686+r*Math.cos(k*Math.PI*2),eave+.056+r*Math.sin(k*Math.PI*2))).slice(1)
     loft(point(.194,.038),point(.219,.029),'Metal','b77d39')
    }
    if(!caps.isTimber(caps.finish(style))&&caps.finish(style)!=='capped'&&style.carving!=='compass'){
     const end=(x,w,h,z)=>section(w,h,.034).map(([a,b])=>P(front-x,a,peak+z+b))
     sweep(tools,[end(.043,.096,.133,.012),end(.236,.116,.157,.024),end(.271,.094,.137,.035)],'e7a766','Oak',true)
    }
   }
   // The two leaves are separate, hinged at the jambs by the viewer.
   const hinges=[]
   for(const sign of [-1,1]){
    // Allow a 2 mm meeting gap between the two 48 mm centre stiles.
    const jamb=sign*.645,edge=sign*.025
    const lo=ledge+.055,hi=eave-.089
    const leaf=name+'Sash'+(sign===1?'R':'L')
    tools.use(leaf)
    for(const t of [jamb,edge])bar(frame(t,lo),frame(t,hi),.043,.048,beam)
    for(const h of [lo,hi,(lo+hi)*.5])bar(frame(jamb,h),frame(edge,h),.043,.042,oak)
    hinges.push({leaf,sign,pivot:frame(jamb,lo)})
   }
   views.push({name,eye:P(Math.min(far-.067,front+1.29),.086,(ledge+eave)*.5-.074),target:frame(0,(ledge+eave)*.5),hinges,far,ledge,eave,peak})
  }
  // A continuous cut edge around the whole deck, including every corner.
  if(lights.length)tools.use('RoofEdge')
  for(const [a,b] of main.values())seal(a,b)
  return views
 }
 return {add,render}
}
module.exports={skin,opening}
