const {steps,arc,sweep:timberSweep,section:profile}=require('./timber.cjs')
// The outline is a 2 m orthogonal grid. L-infinity distance from a supporting
// eave is affine between metre lines and diagonals. Removing a whole supporting
// run extends the neighbouring slopes through to the selected gable.
const {geometry}=require('./mesh.cjs')
const {skin,opening}=require('./dormer.cjs')
const xy=p=>p.slice(0,2).map(x=>Math.round(x*1e6)).join(',')
const edge=(a,b)=>[xy(a),xy(b)].sort().join('|')
function hip(cells,edges,level,pitch,curve,lights=[],options={}){
 const {bow=0,bias=0,wonk=0,knee=0,lower=false,postWidth=23,studWidth=15,postBend=0,braceBend=0,timberVariation=0,storybook=false}=options
 const stud=height=>(height>1.65?postWidth*.008:studWidth*.01)*(storybook?1.24:1)
 const surfaces={},tools=geometry(surfaces),{use,face,bar,loft,beam,lead,oak}=tools
 const datum=(options.storeyHeight||3)*level+knee,depth=.158,out=.38,folds=[],seams=new Map(),samples=new Map()
 const xs=edges.map(e=>e.a[0]),ys=edges.map(e=>e.a[1])
 const xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys)
 const segments=edges.filter(e=>!e.gable&&!e.attach).map(({a,b})=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])])
 if(!segments.length)throw Error('Keep at least one eave on each roof.')
 function point(x,y){
  const k=x+','+y
  if(!samples.has(k)){
   let d=Infinity
   for(const [l,b,r,t] of segments)d=Math.min(d,Math.max(0,l-x,x-r,b-y,y-t))
   samples.set(k,[x,y,d])
  }
  return samples.get(k)
 }
 const panels=[]
 for(const [x,y] of cells)for(const i of [2*x,2*x+1])for(const j of [-2*y-2,-2*y-1]){
  const p=[point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)],c=point(i+.5,j+.5)
  for(let k=0;k<4;k++)panels.push([p[k],p[(k+1)%4],c])
 }
 const maxD=Math.max(...Array.from(samples.values(),p=>p[2]))
 const slope=Math.min(Math.tan(pitch*Math.PI/180),lower?((options.storeyHeight||3)-.57)/maxD:Infinity)
 // Sweep is a reduction of pitch at the foot. Drop is referenced to
 // this roof's rise, not the area or the height of neighbouring wings.
 const sweep=Math.min(slope*.84,options.relative?curve*.84*slope:curve)
 const drop=bow*.01*(options.relative?.34*maxD*slope:1)
 // Bed the roof above the datum so even the steepest fascia clears the
 // bay caps, and the 230 mm plate remains entirely below the slate.
 const bed=.056+Math.max(.145*slope,.39*slope-.205)
 const z=datum+bed
 const northSouth=edges.some(e=>e.gable&&'NS'.includes(e.side))||(!edges.some(e=>e.gable)&&ymax-ymin>=xmax-xmin)
 // Lift the horns near both ends of the ridge and turn the outer
 // corners up. All cheeks, folds and flashings sample this same field.
 const lift=(options.roofLift||0)*.01
 // On a broad ceremonial gable, carry the sweep into the middle
 // third of the roof. The plate and the ridge stay on their seats.
 const longSweep=maxD>=7&&edges.some(e=>e.hallFront)&&storybook
 const rise=(x,y,d)=>{
  const tx=(x-xmin)/(xmax-xmin),ty=(y-ymin)/(ymax-ymin)
  const t=Math.max(0,Math.min(1,northSouth?ty:tx))
  const weight=4*t*(1-t)*(1+bias*.01*(1-2*t))
  const drift=.21*Math.sin(5.17*tx+2.39*ty)+.206*Math.cos(6.9*ty-1.24*tx)
  const bend=wonk*.01*drift-drop*weight
  const horns=(2*t-1)**4
  if(d<0)return -d*lift*(.18+.55*horns)+(storybook?-d*.36*(.22+.78*(1-4*t*(1-t))):0)+d*(slope-sweep/(1-d))+wonk*.01*Math.abs(d)*(.43*drift+.19*Math.cos(6.28*t))
  const hollow=longSweep?.516*sweep*Math.max(0,d-.5)*(1-d/maxD):0
  const straight=d*slope-sweep*d/(1+d)-hollow
  // A cross-wing can have its ridge perpendicular to the main run.
  // Give that gallery its own shallow crown at the two bearings.
  let gallery=0
  if(lift)for(const b of options.bridges||[]){
   const horizontal=b.axis==='X',u=(horizontal?x:-y)*.5-b.at[horizontal?0:1],v=(horizontal?-y:x)*.5-b.at[horizontal?1:0]
   if(u<=0||u>=b.length||v<0||v>b.width)continue
   gallery=Math.max(gallery,arc(u/b.length)*Math.min(.092*b.length,straight*.18))
  }
  const crest=lift*Math.min(1.06,maxD*slope*.31)*horns*(d/maxD)**2
  return straight+crest-lift*gallery+Math.max(-straight*.36,Math.min(straight*.32,bend*d/maxD))
 }
 const pos=([x,y,d],h=0)=>[x,y,z+rise(x,y,d)+h]
 const dies=lights.map(({a,b},index)=>{
  const style=options.dormerStyles?.[index]
  const cap=(style?.dormerRise??72)*.01,ratio=Math.min(.155+.18*cap,.229+Math.max(0,pitch-32)*.006)
  const tx=(b[0]-a[0])/2,ty=(b[1]-a[1])/2,x=a[0]+tx,y=a[1]+ty
  // Grow the little ridge along its own face. The narrowing end can run
  // farther than the cheeks but must finish before a hip or opposing slope.
  // A lower swept haunch needs a longer intersection to keep the
  // dormer upright. Test the entire opening before extending it.
  const front=.35,clear=d=>[-.73,0,.73].every(v=>point(x+tx*v-ty*d,y+ty*v+tx*d)[2]>=d)
  const limit=longSweep&&clear(4.75)?4.75:point(x-ty*2.75,y+tx*2.75)[2]>=2.75?2.75:1.99
  let clearance=2.52
  for(let j=-8;j<=8;j++){
   const v=.73*j/8,t=Math.abs(j)/8
   let d=limit
   const at=u=>[x+tx*v-ty*u,y+ty*v+tx*u]
   while(d>2&&point(...at(d))[2]<d-1e-6)d-=.035
   const available=rise(...at(d),d)-.066
   // Invert the gable height rule in opening() to solve for ridge height.
   clearance=Math.min(clearance,available/(1-ratio*t),available+cap*t)
  }
  const peak=z+clearance
  return {...opening({origin:[x,y],tangent:[tx,ty],base:z,depth,limit,peak,front,ratio,cap}),style}
 })
 const deck=skin(tools,depth,dies,storybook)
 function facet(tri,g,outer=false){
  const [a,b,c]=tri
  const u=b[0]-a[0],v=b[1]-a[1],r=c[0]-a[0],s=c[1]-a[1],det=u*s-r*v
  if(det<1e-8)throw Error('Folded roof triangle at '+xy(a))
  const grad=(m,n)=>[(m*s-n*v)/det,(u*n-r*m)/det]
  const axis=g||grad(b[2]-a[2],c[2]-a[2])
  const p=tri.map(t=>pos(t))
  const actual=grad(p[1][2]-p[0][2],p[2][2]-p[0][2])
  const uv=tri.map(([x,y,d])=>[(axis[1]*x-axis[0]*y)/2.45,(outer?(x-a[0])*axis[0]+(y-a[1])*axis[1]+a[2]:d)*Math.hypot(slope,1)*.5])
  deck.add(p,uv)
  for(let i=0;i<3;i++){
   const m=tri[i],n=tri[(i+1)%3],k=edge(m,n),before=seams.get(k)
   if(!before){seams.set(k,{axis,actual,outer});continue}
   seams.delete(k)
   if(axis.every((h,i)=>Math.abs(h-before.axis[i])<1e-5))continue
   const dx=n[0]-m[0],dy=n[1]-m[1]
   const turn=(axis[1]-before.axis[1])*dx-(axis[0]-before.axis[0])*dy
   if(Math.abs(turn)<.01)continue
   folds.push({a:m,b:n,left:actual,right:before.actual,type:turn>0?'valley':m[2]===n[2]?'ridge':'hip',outer:outer&&before.outer})
  }
 }
 for(const triangle of panels)facet(triangle)
 const normals=new Map()
 for(const {a,b,attach} of edges)for(const p of [a,b]){
  const k=xy(p),o=normals.get(k)||[0,0]
  const nx=(b[1]-a[1])/2,ny=(a[0]-b[0])/2
  if(!attach)normals.set(k,[Math.sign(o[0]+nx),Math.sign(o[1]+ny)])
 }
 use('Verge')
 const abuts=new Set()
 const caps=require('./caps.cjs')
 const verge=options.verge||{trim:'lead'}
 const edgeStyle=caps.treatment(verge,'edge'),heavy=edgeStyle==='hewn'
 const moulded=storybook||edgeStyle==='capped'
 for(const {a,b,attach} of edges)if(attach){
  abuts.add(xy(a));abuts.add(xy(b));abuts.add(xy([(a[0]+b[0])/2,(a[1]+b[1])/2]))
 }
 const {wide:large,frames}=require('./truss.cjs').trusses(tools,edges,point,pos,z,options)
 // Each uninterrupted run is one skin. A return through the plaster
 // at every metre would put two opposite faces on the same plane.
 const returns=new Set()
 for(const e of edges)if(e.gable&&!e.attach)for(const p of [e.a,e.b]){
  const k=e.rot+'/'+xy(p)
  if(returns.has(k))returns.delete(k)
  else returns.add(k)
 }
 const posts=new Set(),pegs=new Set()
 const shape=timberVariation*.0022
 const gableWonk=(verge.gableWonk||0)*.01
 const variation=p=>gableWonk*Math.sin(p[0]*7.31+p[1]*2.39+1.62)
 const offset=(t,w,p)=>arc(t)*(postBend*.01+.075*variation(p))+w*(1+shape*(2*t-1)**4)
 for(const e of edges){
  const {a,b,attach,gable}=e,tx=(b[0]-a[0])/2,ty=(b[1]-a[1])/2
  const mid=point(a[0]+tx,a[1]+ty)
  normals.set(xy(mid),[ty,-tx])
  function rim(p,t){
   const [u,v]=normals.get(xy(p))||[0,0]
   // At a gable heel both mitres use the same distance as the adjoining eave.
   return [p[0]+u*t,p[1]+v*t,p[2]>0||gable&&Math.abs(u)+Math.abs(v)===1?p[2]:-t]
  }
  for(const [l,r] of [[point(...a),mid],[mid,point(...b)]]){
   const left=pos(l),right=pos(r)
   const shift=([x,y,h],t,dz=0)=>[x+ty*t,y-tx*t,h+dz]
   if(attach){
    // The higher wall is the end closure. The folded flashing is on its exterior.
    bar(shift(left,-.124,depth+.05),shift(right,-.124,depth+.05),.131,.144,lead,'Metal')
    continue
   }
   const L=rim(l,out),R=rim(r,out),ul=pos(L),ur=pos(R)
   const g=gable&&l[2]!==r[2]?[tx*(r[2]-l[2]),ty*(r[2]-l[2])]:[-ty,tx]
   facet([L,R,r],g,true);facet([L,r,l],g,true)
   // Profiles are extruded to the same boundary vertices as the top skin.
   // A solid outer edge closes the deck behind the trim, even at a reentrant corner.
   if(heavy){
    const w=verge.trimWidth*.01,h=w*.73
    const section=(A,B,t)=>{
     const U=normals.get(xy(l)),V=normals.get(xy(r)),mix=(a,b)=>a+(b-a)*t
     const o=A.map((x,k)=>mix(x,B[k])),u=mix(U[0],V[0]),v=mix(U[1],V[1])
     const belly=.023*Math.cos(Math.PI*(o[0]+o[1])*.5)
     return profile(w*.446,h+belly,.043).map(([s,z])=>[o[0]+u*(s-.039),o[1]+v*(s-.039),o[2]+z+.081-h])
    }
    // Keep the same longitudinal grain coordinate through every grid cut.
    let A=section(ul,ur,0)
    for(let j=1;j<=4;j++){
     const B=section(ul,ur,j/4)
     for(let k=0;k<8;k++){
      const a=(k+1)%8,pts=[A[k],A[a],B[a],B[k]]
      const uv=pts.map(([x,y],i)=>[(k+(i===1||i===2?1:0))*.174,(x*tx+y*ty)/2])
      face(pts.reverse(),'Oak',k%2?'e5aa68':'d28c4d',uv.reverse())
     }
     if(j===1&&edges.some(q=>q.attach&&(xy(q.a)===xy(l)||xy(q.b)===xy(l))))face(A,'Oak','ad7044')
     if(j===4&&edges.some(q=>q.attach&&(xy(q.a)===xy(r)||xy(q.b)===xy(r))))face(B.reverse(),'Oak','ad7044')
     A=B
    }
   }else if(edgeStyle!=='capped')for(const [low,high,inner,outer,col,mat] of [
    [storybook?-.234:-.114,.138,-.081,.019,beam,'Oak'],[-.075,-.026,.009,.055,'d7a064','Oak'],
    [.11,.167,-.077,.058,lead,'Metal'],[.041,.06,.012,.035,'663e28','Oak'],
    ...(storybook?[[-.25,-.192,-.074,.044,'eeac58','Oak']]:[])]){
    const ring=p=>{
     const [x,y,h]=pos(rim(p,out)),[u,v]=normals.get(xy(p))
     return [[inner,low],[inner,high],[outer,high],[outer,low]].map(([w,k])=>[x+u*w,y+v*w,h+k])
    }
    loft(ring(l),ring(r),mat,col,false)
    // Only terminate an extrusion where it actually butts against a wall.
    if(edges.some(q=>q.attach&&(xy(q.a)===xy(l)||xy(q.b)===xy(l))))face(ring(l).reverse(),mat,col)
    if(edges.some(q=>q.attach&&(xy(q.a)===xy(r)||xy(q.b)===xy(r))))face(ring(r),mat,col)
   }
   // One profiled slate lip, mitred using the same two corner normals
   // as the verge. Recess a joint every third of a metre along the eave.
   if(moulded){
    const ring=(t,gap)=>{
     const A=normals.get(xy(l)),B=normals.get(xy(r)),mix=(a,b)=>a+(b-a)*t
     const p=ul.map((x,j)=>mix(x,ur[j])),u=mix(A[0],B[0]),v=mix(A[1],B[1])
     return [[-.093,.065],[-.095,.183],[.026,.208],[.103,.176],[.135,.105],[.115,.014],[.074,-.026],[-.061,-.014]].map(([d,h])=>{
      const w=d*(1-gap*.32)
      return [p[0]+u*w,p[1]+v*w,p[2]+h*(1-gap*.26)+gap*.026]
     })
    }
    const count=Math.round(Math.hypot(...ul.map((v,i)=>v-ur[i]))*2.8)
    for(let i=0;i<count;i++){
     const a=ring(i/count,1),b=ring((i+.089)/count,0),c=ring((i+.934)/count,0),d=ring((i+1)/count,1)
     loft(a,b,'SlateEdge','343567',false)
     loft(b,c,'SlateEdge',i%2?'424784':'4c518c',false)
     loft(c,d,'SlateEdge','656bab',false)
     if(!i&&edges.some(q=>q.attach&&(xy(q.a)===xy(l)||xy(q.b)===xy(l))))face(a.reverse(),'SlateEdge','343567')
     if(i===count-1&&edges.some(q=>q.attach&&(xy(q.a)===xy(r)||xy(q.b)===xy(r))))face(d,'SlateEdge','343567')
    }
   }
   // House the eave in a continuous raised timber. Plumb-cut
   // rafters and studs use the same endpoints as the roof underside.
   const span=(a,b,d,tint,posts=null)=>{
    const mat='Oak'
    const end=([x,y,z],h)=>[[x-ty*d,y+tx*d,h],[x+ty*d,y-tx*d,h],
                            [x+ty*d,y-tx*d,z],[x-ty*d,y+tx*d,z]]
    const A=end(a[0],a[1]),B=end(b[0],b[1])
    if(posts&&(postBend||timberVariation||braceBend||gableWonk)){
     const [low,high]=posts
     // Fit both end cuts to the post at the height of each arris.
     // The lower and upper cuts are on opposite sides of the uprights.
     const sign=left[2]<right[2]?1:-1
     for(const [p,ring,hand] of [[low,A,sign],[high,B,-sign]]){
      const h=p[2]-z
      for(const q of ring){
       const t=Math.max(0,Math.min(1,(q[2]-z)/h))
       const bend=offset(t,hand*stud(h)*.5,p)-hand*stud(h)*.5
       q[0]+=tx*bend;q[1]+=ty*bend
      }
     }
     if((b[0][0]-a[0][0])*tx+(b[0][1]-a[0][1])*ty<0){A.reverse();B.reverse()}
     const flex=Math.max(-.14,Math.min(.107,braceBend*.006+.084*variation(low)))
     timberSweep(tools,steps(8,t=>A.map((p,i)=>p.map((v,j)=>v+t*(B[i][j]-v)+(j===2?arc(t)*flex:0)))).map(q=>q.reverse()),tint,mat,true)
     return
    }
    // On the opposite rake the lower post comes second. Keep the
    // extrusion winding outward even when the diagonal runs backwards.
    if((b[0][0]-a[0][0])*tx+(b[0][1]-a[0][1])*ty<0)loft(B.reverse(),A.reverse(),mat,tint)
    else loft(A.reverse(),B.reverse(),mat,tint)
   }
   const foot=p=>[p[0],p[1],z]
   // The ring runs counter-clockwise in the wall plane as seen from
   // outside. Its positive extrusion axis points out of the wall.
   const peg=(p,depth,h,r)=>steps(8,t=>{
    const a=t*Math.PI*2,u=r*Math.cos(a)
    return shift([p[0]+tx*u,p[1]+ty*u,p[2]],depth,h+r*Math.sin(a))
   }).slice(1)
   const bedEnd=p=>{
    const [i,j]=normals.get(xy(p))||[ty,-tx]
    // Bevel the outer bearing to the sampled overhang. Keep a small
    // lap inside the deck, even at a high pitch with negative drift.
    const sample=xy(p)===xy(left)?ul:ur
    const d=Math.max(.142,postWidth*.005+.008)
    const top=z+Math.min(0,sample[2]-p[2])*d/out+.012
    // The tie covers both the knee posts and the rafter heels. Cut the
    // same section on the two faces of the mitre, including the arris.
    return [[-d,datum-.009],[-d,z+.012],[d,top],[d,datum+.012],[d-.016,datum-.009]].map(([r,h])=>[p[0]+r*i,p[1]+r*j,h])
   }
   loft(bedEnd(left),bedEnd(right),'Oak','b3784f',false)
   if(gable&&(l[2]||r[2])){
    // The plaster stops inside the rafter. It must never share a face
    // with the underside of the roof, even when the eave turns upwards.
    const rebate=p=>[p[0],p[1],p[2]-Math.min(.094,(p[2]-z)*.52)]
    const wall=[foot(left),foot(right)]
    if(r[2])wall.push(rebate(right))
    if(l[2])wall.push(rebate(left))
    // A boarded soffit follows the very same diagonal as facet(L,R,r).
    // Wrap the exposed edge without leaving a wedge over the rake.
    const below=p=>[p[0],p[1],p[2]-(p===ur||p===ul?.146:.126)]
    const above=p=>[p[0],p[1],p[2]+.009]
    face([right,ur,ul].map(below),'Oak','b97949')
    face([left,right,ul].map(below),'Oak','b97949')
    for(const [a,b] of [[ul,ur],[right,left],...(!l[2]?[[left,ul]]:[]),...(!r[2]?[[ur,right]]:[])])
     face([below(a),below(b),above(b),above(a)],'Oak','c58350')
    const inner=wall.map(p=>shift(p,-.073)),outer=wall.map(p=>shift(p,.073))
    const stone=large.get(e)?.stone
    const palette=stone&&require('./college.cjs').palettes[verge.stone]
    const fill=stone?palette.rock:'Plaster'
    const dye=stone?palette.stone:'ffdea5'
    const plaster=(q,s)=>face(q,fill,dye,q.map(([x,y,h])=>[s*(tx*x+ty*y)/2,(h-z)/2]))
    plaster(outer,1)
    plaster(inner.slice().reverse(),-1)
    for(let i=0;i<wall.length;i++){
     const j=(i+1)%wall.length
     if(xy(wall[i])===xy(wall[j])&&!returns.has(e.rot+'/'+xy(wall[i])))continue
     face([inner[j],outer[j],outer[i],inner[i]],fill,dye)
    }
    if(stone)continue
    const ends=[left,right],truss=large.get(e)
    if(!truss)for(const p of ends){
     const peak=p[2]-z
     if(peak<.185||posts.has(xy(p)))continue
     posts.add(xy(p))
     const w=stud(peak)
     // Cut the entire head parallel to the adjacent sampled rafters,
     // including both sides at the apex. The rafter covers the shoulder
     // on both faces. The foot is housed slightly below the tie.
     const rake=u=>{
      const side=Math.sign(u)
      const q=point(p[0]+tx*side,p[1]+ty*side)
      return Math.max(.067,peak+Math.abs(u)*(pos(q)[2]-p[2])-.081)
     }
     const curved=(postBend||timberVariation||gableWonk)&&peak>.6
     const cross=curved?profile(w*.5,.1225):[[-w/2,-.1225],[w/2,-.1225],[w/2,.1225],[-w/2,.1225]]
     const rings=steps(curved?8:1,t=>cross.map(([u,v])=>{
      const x=curved?offset(t,u,p):u
      return [p[0]+x*tx-ty*v,p[1]+x*ty+tx*v,z-.014+(rake(u)+.014)*t]
     }))
     // Where the two slopes meet, a flat cut between the arrises can
     // miss the ridge, especially on wide posts. Keep the original UVs
     // down the length and close the head with two planes along the fold.
     const head=rings.at(-1),half=head.length/2
     const apex=z+rake(0)
     // Ignore sub-2 mm drift along a single slope. It is completely
     // inside the seat and would create slivers at export precision.
     const crown=apex>(head[0][2]+head[1][2])/2+.002
     timberSweep(tools,rings,oak,'Oak',storybook&&!!curved,true,!crown)
     if(crown){
      const front=shift([p[0],p[1],apex],.1225),back=shift([p[0],p[1],apex],-.1225)
      face([head[0],head[1],front],'Oak',oak)
      face([head[half],head[half+1],back],'Oak',oak)
      face([front,...head.slice(1,half+1),back],'Oak',oak)
      face([back,...head.slice(half+1),head[0],front],'Oak',oak)
     }
     // Recessed enamel sun and a faceted brass rim on tall gable posts.
     if(storybook&&peak>=2.12&&p[2]>=pos(point(p[0]-tx,p[1]-ty))[2]&&p[2]>=pos(point(p[0]+tx,p[1]+ty))[2]){
      const node=(a,r,d)=>shift([p[0]+tx*r*Math.cos(a),p[1]+ty*r*Math.cos(a),p[2]-.99+r*Math.sin(a)],d)
      const ring=(r,d)=>Array.from({length:24},(_,i)=>node(i*Math.PI/12,r,d))
      loft(ring(.52,.113),ring(.556,.19),'Oak','9a5536')
      loft(ring(.557,.19),ring(.513,.252),'Metal','ffbc46')
      loft(ring(.457,.25),ring(.436,.265),'Metal','1f465f')
      for(let j=0;j<12;j++){
       const a=j*Math.PI/6
       const ray=d=>[node(a,.115,d),node(a-.27,.22,d),node(a,j%2?.336:.423,d),node(a+.27,.22,d)]
       loft(ray(.26),ray(.291),'Metal',j%2?'eda43e':'ffdb70')
      }
      loft(ring(.184,.26),ring(.133,.326),'Metal','ffac3d')
      loft(ring(.132,.325),ring(.064,.375),'Metal','ffdd78')
     }
     if(peak>.6)loft(peg(p,-.142,-.101,.026),peg(p,.142,-.101,.026),'Oak','dfb267')
    }
    const [low,high]=left[2]<right[2]?ends:ends.slice().reverse()
    const P=(f,h)=>[low[0]*(1-f)+high[0]*f,low[1]*(1-f)+high[1]*f,h]
    // Upper and lower edges of the principal rafter both follow the
    // underside. The heel is housed into the raised plate.
    const rafter=(p,q)=>{
     const heel=p[2]===z?Math.max(0,p[2]-q[2])*(truss?.depth??.135)/out:0
     return [[p[0],p[1],p[2]-heel],p[2]-(truss?.rake??.17)-heel]
    }
    span(rafter(left,ul),rafter(right,ur),truss?.depth??.135,'be865b')
    if(storybook&&l[2]&&r[2]&&l[2]!==r[2]){
     // Seat the shank behind the 19 mm outer face of the fly rafter.
     const p=ul[2]<ur[2]?ul:ur
     loft(peg(p,-.014,-.128,.039),peg(p,.031,-.128,.036),'Metal','59413c')
     loft(peg(p,.026,-.128,.024),peg(p,.041,-.128,.018),'Metal','f8c269')
    }
    if(!truss&&low[2]-z>.62){
     // Parallel edges, end faces trimmed to the two receiving posts.
     // Allow a deeper lap when the timber has shaped shoulders.
     const lap=(postBend||timberVariation||gableWonk) ? .031 : .012
     const dl=Math.max(0,stud(low[2]-z)/2-lap),dh=Math.max(0,stud(high[2]-z)/2-lap)
     const top=low[2]-.19,below=z+.045
     const t=Math.min((top-below)*.56,studWidth*.0097*Math.hypot(1,(top-below)/(1-dl-dh)))
     span([P(dl,top),top-t],[P(1-dh,below+t),below],.099,'c58854',[low,high])
     for(const p of [P(0,top-t*.5),P(1,below+t*.5)]){
      const k=xy(p)+'/'+Math.round(p[2]*12)
      if(pegs.has(k))continue
      pegs.add(k)
      const h=p[2]-z
      const peak=pos(point(p[0],p[1]))[2]-z
      const flex=peak>.6?offset(h/peak,0,p):0
      const seat=[p[0]+tx*flex,p[1]+ty*flex,p[2]]
      if(storybook){
       const radius=Math.min(.034,stud(peak)*.21)
       loft(peg(seat,-.134,0,radius),peg(seat,.132,0,radius),'Oak','714231')
       loft(peg(seat,.13,0,radius*.73),peg(seat,.142,0,radius*.6),'Metal','f7be61')
      }else bar(shift(seat,-.13),shift(seat,.13),.037,.037,'e7b77a')
     }
    }
   }
  }
 }
 use('Canopy')
 const views=deck.render()
 use('Flashing')
 // Merge the cross sections on each side of every bend. Terminal cover plates
 // enclose all exposed cap ends, while sloped seams land on the actual faces.
 const joints=new Map()
 for(const f of folds){
  const {a,b,type}=f,dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)
  f.start=pos(a,depth+.112);f.end=pos(b,depth+.112)
  for(const p of [a,b]){
   const k=xy(p),j=joints.get(k)||{p,items:[]}
   j.items.push(f);joints.set(k,j)
  }
  f.n=[-dy/len,dx/len]
 }
 const config=options.flashing||{trim:'lead'}
 caps.folds(tools,joints,folds,xy,pos,depth,config,abuts)
 for(const {p,items} of joints.values()){
  const n=items.length
  // End the ridge in the wall. A free-standing terminal or carved
  // projection at this station would puncture the adjoining room.
  if(abuts.has(xy(p)))continue
  const end=n===1&&items[0].type==='ridge'
  if(n===2&&Math.abs(items[0].n[0]*items[1].n[0]+items[0].n[1]*items[1].n[1])>.9999)continue
  if(n===1&&!end)continue
  const [x,y,h]=pos(p,depth)
  const ring=(r,k)=>Array.from({length:8},(_,i)=>[x+Math.cos(i*Math.PI/4)*r,y+Math.sin(i*Math.PI/4)*r,h+k])
  const main=items.find(f=>f.type==='ridge')||items.find(f=>f.type==='hip')||items[0]
  const local=main.ridgeId&&config.overrides?.[main.ridgeId]
  const width=main.ridgeId?(local?.ridgeWidth??config.ridgeWidth??config.trimWidth):config.trimWidth
  const treatment=caps.treatment(local?{...config,...local}:config,main.type)
  if(treatment==='capped'){
   if(n>2){
    const w=width*.00645,lip=caps.tiles[caps.cover(config)][2]
    loft(ring(w,-.042),ring(w*.94,w*.46),'SlateEdge',lip[1])
    loft(ring(w*.95,w*.46),ring(w*.61,w*.75),'SlateEdge',lip[3])
   }
   continue
  }
  if(caps.isTimber(treatment)){
   if(items.some(f=>f!==main&&f.type===main.type&&Math.abs(f.n[0]*main.n[0]+f.n[1]*main.n[1])>.99999))continue
   if(!end&&n>2){
    const w=width*.0063
    loft(ring(w,-.067),ring(w*.92,w*.84),'Oak','bc784b')
    loft(ring(w*.92,w*.84),ring(w*.524,w*1.27),'Oak','e5ac75')
   }
   continue
  }
  const size=Math.max(1,width/42)
  const cap=(.12+(end?.096:0))*size
  loft(ring(.185*size,-.104),ring(.15*size,cap),'Metal','896543')
  loft(ring(.153*size,cap-.01),ring(.091*size,cap+.062),'Metal','c99848')
  if(end&&options.carving==='compass'){
   const f=items[0],other=f.a===p?f.b:f.a
   const len=Math.hypot(x-other[0],y-other[1])
   require('./fantasy.cjs').carvedEnd(tools,[x,y,h+.042],(x-other[0])/len,(y-other[1])/len,1.22,config.bands!=='none')
  }else if(storybook&&end){
   loft(ring(.112,cap+.058),ring(.086,cap+.236),'Metal','55384a')
   loft(ring(.087,cap+.23),ring(.179,cap+.426),'Metal','fca839')
   loft(ring(.179,cap+.426),ring(.008,cap+.815),'Metal','ffda6d')
  }else loft(ring(.091,cap+.06),ring(.012,cap+(end?.356:.228)),'Metal','e5b966')
 }
 const section=Array.from({length:2*maxD+2},(_,i)=>{
  const d=i?(i-1)*.5:-out
  return [d,d*slope,rise((xmin+xmax)/2,(ymin+ymax)/2,d)]
 })
 return {surfaces,folds,views,slope,plate:z,profile:{frames,section,slope,maxD,bed,sweep,drop}}
}
module.exports={hip}
