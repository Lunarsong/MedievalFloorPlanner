// One cross-section per corner, shared by the adjoining lengths. +Y (local)
// points into the house. Sweep from the outside so the winding stays outward.
const {geometry}=require('./mesh.cjs')
const key=p=>p.join(',')
function outline(edges){
 const normals=new Map()
 for(const e of edges){
  const [x,y]=e.a,u=Math.sign(e.b[1]-y),v=Math.sign(x-e.b[0])
  for(const p of [e.a,e.b]){
   const [i,j]=normals.get(key(p))||[0,0]
   normals.set(key(p),[Math.sign(u+i),Math.sign(v+j)])
  }
 }
 return {normals}
}
function frame(surfaces,put,recipe={}){
 const width=(recipe.postWidth||23)/100
 const {face,loft,use,bar}=geometry(surfaces)
 function begin(name,group){use(name);put(group,name,0,0,0)}
 // Straight-run UVs are indexed by station along the run, even where the
 // adjoining wall trims the cross section at 45 degrees.
 function course(a,b,na,nb,z,section,mat,col,caps=false){
  const x=b[0]-a[0],y=b[1]-a[1],len=Math.hypot(x,y)
  const ring=(p,n)=>section.map(([d,h])=>[p[0]+n[0]*d,p[1]+n[1]*d,z+h])
  const l=ring(a,na),r=ring(b,nb)
  let offset=0
  for(let i=0;i<l.length;i++){
   const j=(i+1)%l.length,pts=[l[j],r[j],r[i],l[i]]
   const size=Math.hypot(section[i][0]-section[j][0],section[i][1]-section[j][1])
   const uv=pts.map(([X,Y],k)=>{
    const along=(X*x+Y*y)/len,across=offset+(k<2?size:0)
    return mat==='Oak'?[across/.75,along/2]:[along/2,across/2]
   })
   face(pts,mat,col,uv)
   offset+=size
  }
  if(caps){face(l.slice().reverse(),mat,col);face(r,mat,col)}
 }
 // For a south-facing edge the normal is -Y. Viewed along +X the rings
 // must go up on their inside and down on their outside.
 const band=(a,b,l,r,z,d,e,h,t,m,c,cap)=>course(a,b,l,r,z,[[d,h],[d,t],[e,t],[e,h]],m,c,cap)
 // A shallow inner lining covers only the back of the foundation.
 // All mouldings share the same mitres and stop at a door reveal.
 function finishWall(a,b,l,r,z,lining){
  const strip=(d,e,h,t,col,mat='Oak')=>band(a,b,l,r,z,-e,-d,h,t,mat,col,true)
  const panels=lining==='panels',exposed=lining==='exposed'
  if(lining&&!exposed){
   strip(.057,.113,0,.544,panels?'c48558':'ffe4b8',panels?'Oak':'Plaster')
   strip(.069,.146,.536,.592,'c8875f')
   if(panels){
    strip(.106,.14,.10,.162,'ab7153')
    for(let i=0;i<5;i++){
     const u=(i+.5)/5
     const p=a.map((v,j)=>v+(b[j]-v)*u+(j?b[0]-a[0]:a[1]-b[1])*.062)
     bar([...p,z+.16],[...p,z+.543],.055,.055,'e6ab76')
    }
   }
  }
  if(recipe.skirting){
   const d=exposed?.17:.115
   strip(d-.046,d+.039,0,.121,'a67150')
   strip(d-.008,d+.047,.114,.14,'e2a16c')
  }
 }
 function footing(edges,name='Stonework',group='Floor0',outlineEdges=edges){
  begin(name,group)
  const {normals}=outline(outlineEdges)
  const dressed=recipe.masonry&&require('./components.cjs').settings(recipe,'Stonework/Floor0/0/0/0/0').masonry==='dressed'
  for(const {a,b,kind} of edges){
   const l=normals.get(key(a)),r=normals.get(key(b)),door=kind==='door'||kind==='turret'
   const cover=!door&&recipe.lining&&recipe.lining!=='exposed'
   band(a,b,l,r,0,cover?-.065:-.166,.166,-.7,door?-.008:.316,'Rubble','e3dbc9',true)
   if(!door){
    course(a,b,l,r,0,[[cover?-.065:-.182,.316],[cover?-.065:-.182,.369],[cover?-.052:-.167,.382],[.167,.382],[.182,.369],[.182,.316]],'Stone','dfc5a0',true)
    band(a,b,l,r,0,cover?-.065:-.125,.125,.382,.51,'Oak','ac7756',true)
    // One chamfered plinth per bay with a contrasting lozenge boss.
    // The continuous foundation behind remains a single textured course.
    if(dressed){
     const dx=(b[0]-a[0])/2,dy=(b[1]-a[1])/2
     const P=(u,d,h)=>[a[0]+dx*(1+u)+dy*d,a[1]+dy*(1+u)-dx*d,h]
     const end=(d,w,k)=>[[-w,-k],[w,-k],[w+.057,-k+.057],[w+.057,k-.057],[w,k],[-w,k],[-w-.057,k-.057],[-w-.057,-k+.057]].map(([u,h])=>P(u,d,h+.06))
     loft(end(.155,.752,.207),end(.223,.689,.153),'Stone','c8b097')
     const boss=(d,w)=>[P(0,d,-w+.06),P(w,d,.06),P(0,d,w+.06),P(-w,d,.06)]
     loft(boss(.222,.151),boss(.257,.118),'Stone','ecd1ab')
     loft(boss(.254,.092),boss(.274,.059),'Metal','ae7240')
    }
    if(recipe.lining)finishWall(a,b,l,r,0,recipe.lining)
   }
  }
 }
 function floor(level,f,top,partitions){
  const {edges}=level,{normals}=outline(edges),base=f*(recipe.storeyHeight||3),layer='Floor'+f
  const post=new Set()
  // Extend both faces at a projecting corner, including the floor quadrant.
  // Each strip and return is owned once, by its outgoing edge.
  const joined=new Map()
  for(const e of edges){
   const [x,y]=e.a,dx=(e.b[0]-x)/2,dy=(e.b[1]-y)/2
   for(const p of [e.a,e.b]){
    const k=key(p),n=joined.get(k)||[0,0]
    if(e.offset)n[dx?1:0]=(dy||-dx)*e.offset
    joined.set(k,n)
   }
  }
  const shifted=p=>p.map((x,j)=>x+joined.get(key(p))[j])
  begin('Bressummer'+f,layer)
  for(const e of edges){
   const {a,b,rot,offset:d=0}=e,dx=(b[0]-a[0])/2,dy=(b[1]-a[1])/2
   const l=normals.get(key(a)),r=normals.get(key(b))
   const A=shifted(a),B=shifted(b)
   const at=(t,v,h)=>[a[0]+dx*t+dy*v,a[1]+dy*t-dx*v,base+h]
   const along=p=>(p[0]-a[0])*dx+(p[1]-a[1])*dy
   const u=along(A),v=along(B)
   const putPost=(p,node,tail)=>{
    const k=key(p)
    if(post.has(k))return
    post.add(k)
    if(top)bar([...p,base],[...p,base+.95],width,width,'dc9d70')
    else put(layer,'Post',...p,base,rot,['Post',f,...node,...(tail?[tail]:[])].join('/'))
   }
   putPost(A,a)
   // Keep the posts at the ends of a standard bay. In a short return a
   // single deeper post replaces two overlapping timbers.
   for(const [s,t] of [[u,0],[2,v]]){
    if(t-s<.00001)continue
    const h=top?.95:recipe.storeyHeight-.2
    if(t-s<=width+.004){
     // The standard bay stops half a post short of its grid node.
     // Carry the jamb all the way from the corner to that reveal.
     const mid=(s+t)/2+(s===2?-1:1)*(width/4-.0015)
     bar(at(mid,d,0),at(mid,d,h),dx?t-s+width/2+.004:width-.013,dx?width-.013:t-s+width/2+.004,'cc895c')
     continue
    }
    putPost(at(s===0||s===2?s:t,d,0).slice(0,2),s===2?b:a,e.side)
    bar(at(s,d,h/2),at(t,d,h/2),.15,h,'ffe4b8','Plaster')
    for(const [height,depth] of [[.069,.138],[h-.095,.19]])bar(at(s,d,height),at(t,d,height),.206,depth,'c08760')
   }
   // Rim and drip mouldings meet on the same mitre line. Set their top
   // just below the walking face. There is no corner cube or stacked plate.
   if(f){
    band(A,B,l,r,base,0,.167,-.2,-.003,'Oak','ce926c')
    band(A,B,l,r,base,.166,.196,-.081,-.028,'Oak','ffca90')
    band(A,B,l,r,base,.166,.182,-.173,-.154,'Oak','956344')
   }
   if(recipe.skirting&&(top||!recipe.turrets.some(([i,j,s])=>i===e.x&&j===e.y&&s===e.side)))finishWall(A,B,l,r,base)
   if(!d)continue
   if(f===1)bar(at(0,0,-.223),at(2,0,-.223),.239,.064,'ba8059')
   const slab=(w,h,q,k)=>{
    if(h-w<1e-7||k-q<1e-7)return
    const ring=z=>[at(w,k,z),at(h,k,z),at(h,q,z),at(w,q,z)]
    const lid=(ps,sign)=>face(ps,sign===1?'Boards':'Oak',sign===1?'fff6e2':'ffca90',ps.map(([x,y])=>[-sign*y/2,x/2]))
    lid(ring(0),1);lid(ring(-.2).reverse(),-1)
    loft(ring(-.2),ring(0),'Oak','bf8860',false)
   }
   slab(0,2,0,d)
   if(u<0)slab(u,0,0,d)
   if(f===1){
    for(const t of [.26,1.74]){
     bar(at(t,-.04,-.27),at(t,d+.124,-.27),.17,.147,'a76e4a')
     if(d>.14){
      bar(at(t,.045,-.603),at(t,d+.012,-.256),.116,.108,'c48958')
      bar(at(t,.082,-.66),at(t,.082,-.299),.145,.128,'a46a46')
     }
     put(layer,'Corbel',...at(t,d+.015,-.18),rot,['Corbel',f,e.x,e.y,e.side,t<1?'L':'R'].join('/'))
    }
   }
  }
  // A partition at a projecting wall still ends at its old post. Fill
  // the space from that post to the receiving stud across the new floor.
  for(const e of partitions)for(const [end,other] of [[e.a,e.b],[e.b,e.a]]){
   const target=shiftedOrNull(end)
   if(!target)continue
   const dx=target[0]-end[0],dy=target[1]-end[1]
   if(dx*(end[0]-other[0])+dy*(end[1]-other[1])<=0)continue
   e[end===e.a?'startReturn':'endReturn']=Math.hypot(dx,dy)
   const cross=(h,width,height,tint,mat)=>bar([...end,base+h],[...target,base+h],width,height,tint,mat)
   cross(1.36,.148,2.48,'ffe4b8','Plaster')
   cross(.065,.208,.13,'b48363')
   cross(2.7,.221,.2,'e2ad7f')
   cross(2.9,.194,.20,'ad7754')
  }
  function shiftedOrNull(p){return joined.has(key(p))?shifted(p):null}
  return post
 }
 function head(edges,base,group,name){
  const {normals}=outline(edges)
  begin(name,group)
  for(const {a,b,attach} of edges){
   if(attach)continue
   const l=normals.get(key(a)),r=normals.get(key(b))
   band(a,b,l,r,base,-.11,.118,-.2,0,'Oak','bb8058')
   band(a,b,l,r,base,.116,.141,-.15,-.12,'Oak','edb47f')
  }
 }
 return {footing,floor,head}
}
module.exports={frame,outline}
