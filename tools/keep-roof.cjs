// Roof furniture above the ceiling of the highest occupied storey.
// Work in a local frame along the long side of the painted rectangle.
const {sweep,section,steps}=require('./timber.cjs')
const {repeats}=require('./campus-uv.cjs')
const caps=require('./caps.cjs')
const {moulding}=require('./gothic.cjs')
const styles={classic:'Open battlements',paired:'Twin ridges',lantern:'High lantern'}
const both=[-1,1],metal='Metal',stone='Stone'
const clamp=(a,b,x)=>Math.max(a,Math.min(b,x))

// One trapezoid per course and face. Measure the fall down each roof
// separately, even when an offset summit makes one slope much steeper.
function hip(g,K,levels){
 const {C}=K,unit=repeats[C.tile]
 for(let i=0;i<4;i++){
  const u=[1,0,-1,0][i],v=[0,1,0,-1][i]
  const edge=({x,y,a,b,z},s)=>[x+a*(u*s+v),y+b*(v*s-u),z]
  const paths=levels.map(q=>[edge(q,-1),edge(q,1)])
  let course=0
  for(let j=1;j<paths.length;j++){
   const [a,b]=paths[j-1],[d,c]=paths[j]
   const rise=c[2]-b[2],run=(c[1]-b[1])*u-(c[0]-b[0])*v
   const next=course+Math.hypot(run,rise)
   const p=[a,b,c,d]
   g.face(p,C.tile,C.roof,p.map(([x,y],k)=>[(x*u+y*v)/unit,(k<2?course:next)/unit]))
   course=next
  }
  // Narrow each roll before the two hips meet the same ridge cap.
  const rings=paths.map(([,p],j)=>{
   const w=Math.min(.129,.82*levels[j].b)
   return section(w,w,w*.47).map(([x,y])=>[p[0]+x,p[1]+y,p[2]])
  })
  sweep(g,rings,K.gold,metal)
 }
}

// A hooded vent stands on the pitch. Terminate the cheek and tile
// courses just inside the actual slope, including on a curved roof.
function vent(g,K,x,side,levels,size){
 const {C,gold,trim}=K,z=levels[0].z+.158
 const at=h=>{
  const j=levels.findIndex(p=>p.z>=h)
  const y=i=>levels[i].y+side*levels[i].b
  if(j<=0)return y(j<0?levels.length-1:0)
  return y(j-1)+(y(j)-y(j-1))*(h-levels[j-1].z)/(levels[j].z-levels[j-1].z)
 }
 const front=at(z)+side*.158
 const pt=(u,v,h)=>[x-u*side*size,front-v*side*size,z+h*size]
 const end=(u,h)=>[x-u*side*size,at(z+h*size)-side*.098,z+h*size]
 const edge=[[-.827,0],[.827,0],[.827,1.289],[0,2.22],[-.827,1.289]]
 const base=edge.map(([u,h])=>pt(u,0,h))
 g.face(base,stone,trim)
 for(const i of [1,4]){
  const j=(i+1)%5
  g.face([base[i],end(...edge[i]),end(...edge[j]),base[j]],C.rock,C.stone)
 }
 const slat=(u,v,h,w,d,t,c,m=metal)=>g.box(...pt(u,v,h),w*size,d*size,t*size,c,m)
 slat(0,.069,-.112,1.957,.772,.224,trim,stone)
 slat(0,.101,-.167,1.726,.687,.147,C.edge,'Oak')
 // Pitch the blades towards the sill between the two uprights. The
 // shadow inside is one recessed surface behind the blades.
 const shade=[[-.593,.092],[.593,.092],[.593,1.261],[-.593,1.261]]
 g.face(shade.map(([u,h])=>pt(u,-.032,h)),metal,'2d1e1b')
 for(let i=0;i<5;i++){
  const h=.185+i*.212
  const blade=u=>[[-.208,0],[-.062,.071],[-.062,.142],[-.208,.064]].map(([v,t])=>pt(u,v,h+t))
  g.loft(blade(-.608),blade(.608),'Oak',C.edge)
 }
 slat(0,-.244,.114,.11,.127,1.214,gold)
 const map=p=>p.map(q=>pt(...q))
 const frame={face:(p,...args)=>g.face(map(p),...args),loft:(p,q,...args)=>g.loft(map(p),map(q),...args)}
 const rake=[[-1.076,1.148],[0,2.379],[1.076,1.148]]
 moulding(frame,rake,-.179,.201,.177,C.edge,false,'Oak')
 moulding(frame,rake,-.351,.076,.056,gold,false,metal)
 const gem=pt(0,-.065,1.621)
 g.hoop(gem,.168*size,.043*size,[1,0,0],[0,0,1],gold,metal,8)
 slat(0,-.013,1.47,.271,.126,.313,C.cloth,'Pigment')
 for(const s of both){
  slat(s*.672,-.096,.062,.169,.272,1.23,gold)
  // Project the top and underside to the same roof, retaining an
  // apron at the foot so daylight cannot show through the return.
  const a=[pt(0,-.271,2.412),pt(s*1.065,-.271,1.206),end(s*1.065,1.206),end(0,2.412)]
  if(s<0)a.reverse()
  g.face(a,C.tile,C.roof)
  g.face(a.map(([x,y,h])=>[x,y,h-.082*size]).reverse(),'Oak',C.edge)
  g.bar(pt(s*1.049,-.272,1.157),end(s*1.049,1.157),.13*size,.144*size,C.edge,'Oak')
 }
 const peak=pt(0,-.266,2.456)
 g.bar(peak,end(0,2.456),.141*size,.139*size,gold,metal)
 g.drum(...pt(0,-.265,2.38),.127*size,.021*size,.449*size,gold,metal,8)
}

function stack(g,K,x,y,h){
 const {C,trim}=K
 const stone=(z,w,d,t,c=trim,m='Stone')=>g.box(x,y,z,w,d,t,c,m)
 stone(.142,1.72,1.253,h-.278,C.stone,C.rock)
 stone(h-.821,1.91,1.418,.231)
 stone(h-.378,2.035,1.527,.364)
 stone(h-.014,2.18,1.674,.161,'c9bca6')
 for(const s of both){
  const a=x+s*.469,z=h+(s<0?.956:1.223)
  g.drum(a,y,h+.11,.399,.331,z-h-.11,C.stone,C.rock,8)
  g.drum(a,y,z-.088,.382,.456,.268,trim,'Stone',8)
  g.band(a,y,z+.162,.32,.024,'2e2927',metal,8)
 }
}

function build({K,put},r,[x,y],[R,D],z,pitch){
 const {C,gold,trim}=K,lantern=r.keepRoof==='lantern'
 put('Roof','Citadel@'+[R,D,r.fortified,'covered'],x,y,z,0,()=>K.keepCap(R,D,false))
 const a=Math.max(R,D)-1.52,b=Math.min(R,D)-1.52,turn=R<D?90:0
 const pitchScale=pitch/47,sag=.63*r.curve/100
 const eaves=2.703,level=eaves+Math.min(12,b*1.172)*pitchScale
 const centre=Math.min(a*.163,2.71)
 const id=[a,b,pitch,r.keepRoof,r.curve,r.cover,r.trim,r.trimWidth,r.ridgeWidth]
 put('Roof','Pavilion@'+id,x,y,z,turn,()=>K.shape(g=>{
  const deck=(h,w,d,t,c,m)=>g.box(0,0,h,2*w,2*d,t,c,m)
  deck(.024,a-.494,b-.494,eaves-.21,C.stone,C.rock)
  deck(eaves-.48,a-.369,b-.369,.219,trim,stone)
  deck(eaves-.276,a-.206,b-.206,.212,C.edge,'Oak')
  deck(eaves-.086,a,b,.091,gold,metal)
  const slopes=(cy,d,base,top,X,Y,h,exposed)=>{
   const levels=steps(12,t=>({x:t*X,y:cy+t*(Y-cy),a:a-t*(a-base),b:d-t*(d-top),
    z:eaves+h*t*(1-sag*(1-t))}))
   hip(g,K,levels)
   const stop=levels.at(-1)
   if(lantern){
    g.box(X,Y,stop.z-.099,base*2+.146,top*2+.146,.274,trim)
    g.box(X,Y,stop.z+.138,base*2+.299,top*2+.299,.137,gold,metal)
   }else{
    const config={...K.roofTrim,trimWidth:r.ridgeWidth??K.roofTrim.trimWidth}
    const slope=(stop.z-levels.at(-2).z)/(levels.at(-2).b-top)
    caps.run(g,[[-base,Y,stop.z],[base,Y,stop.z]],[0,1],'ridge',config,(_,s,d)=>-Math.max(0,Math.abs(d)-top)*slope)
   }
   const n=clamp(2,7,Math.round(a/2.847)),size=Math.min(1,h*.31,(a-1.6)/n*.524)
   for(const side of exposed)for(let j=0;j<n;j++)
    vent(g,K,(j-(n-1)/2)*(a*1.14/n),side,levels,size)
  }
  if(lantern){
   slopes(0,b,2.48,2.48,centre,0,level-eaves,both)
   stack(g,K,-a*.557,b*.187,eaves+(level-eaves)*.818)
  }else{
   const d=b*.535
   const h=Math.min(d*1.38,8.3)*pitchScale
   const ridge=a-d*.823
   slopes(d-b,d,ridge,.057,0,d-b,h,[-1])
   slopes(d+.163,b-d-.163,ridge+.377,.057,0,d+.163,h*.874,[1])
   g.box(0,2*d-b+.163,eaves-.034,2*a-.106,.418,.095,C.edge,metal)
   for(const s of both)stack(g,K,s*ridge*.785,-b*.079,eaves+h*(s<0?1.326:1.117))
  }
 }))
 if(lantern)put('Roof','Belfry@deck,'+r.pitch,x+(turn?0:centre),y+(turn?centre:0),z+level+1.431,0,()=>K.lanternTower(false))
}
module.exports={build,styles}
