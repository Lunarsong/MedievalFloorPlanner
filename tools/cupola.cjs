// Round metalwork seated on the actual tower outline. The little drum
// keeps the glazing vertical even on a swept or very shallow cupola.
const {PI,sin,cos,hypot}=Math
const {sweep}=require('./timber.cjs')
const tau=2*PI
function dimensions(r,R,pitch){
 const carved=!!r.crownStyle&&r.crownStyle!=='classic',astral=r.crownStyle==='astral'
 const count=carved?4*Math.max(2,Math.round(R*.425)):R>=7?16:12
 const base=carved?R*.505+.928:R*.36+.38
 const rise=carved?R*(astral?.893:1.019)*Math.pow(pitch/47,.8):R*1.16*pitch/47
 return {carved,astral,count,base,rise}
}
function cupola(g,K,r,core,R,pitch){
 const {trim,gold}=K
 const {carved,astral,count,base,rise}=dimensions(r,R,pitch),N=count*6
 const lean=(r.apex==='east'?1:r.apex==='west'?-1:0)*R*.24
 const s=R/6
 if(core){
  const ring=(d,h)=>core.polygon.map(([x,y])=>[x*(1+d/R),y*(1+d/R),h])
  g.loft(ring(.07,-.29),ring(.35,.06),'Stone',trim)
  g.loft(ring(.35,.06),ring(.23,.23),'Metal',gold)
  g.loft(ring(.23,.23),ring(.12,.31),'Stone',trim)
 }else g.band(0,0,-.14,R+.15,.42,trim,'Stone',N)
 if(carved){
  // The windowed drum is hollow between the continuous beds. Its lights
  // and shafts are instanced once per copper panel by build().
  const course=(z,h,a,b,c,m='Stone')=>g.drum(0,0,z,R*a,R*b,h,c,m,N)
  course(.267,.255,1.038,1.057,trim)
  course(.503,.108,1.064,1.064,gold,'Metal')
  course(.592,.155,1.041,.996,'dfc9ab')
  course(base-.48,.184,.992,1.064,trim)
  course(base-.314,.098,1.068,1.072,gold,'Metal')
  course(base-.229,.205,1.079,1.1,trim)
  course(base-.035,.119,1.104,1.09,gold,'Metal')
 }else oculi(g,K,R,N,count,s,base)
 copper(g,K,{R,N,count,s,base,rise,lean,carved,astral})
}

function oculi(g,{C,trim,gold},R,N,count,s,base){
 const drum=(z,a,b,h,color,mat='Metal')=>g.drum(0,0,z,R*a,R*b,h,color,mat,N)
 drum(.27,1.04,1,.22,trim,'Stone')
 drum(.47,.98,.98,base-.55,C.stone,'Stone')
 drum(.48,1.016,1.003,.13,gold)
 drum(base-.32,1,1.073,.26,trim,'Stone')
 drum(base-.09,1.078,1.065,.17,gold)
 for(let j=0;j<count;j++){
  const a=tau*j/count,u=[-sin(a),cos(a),0],v=[0,0,1]
  const p=(x,y,z)=>[cos(a)*y-sin(a)*x,sin(a)*y+cos(a)*x,z]
  const o=p(0,R*.994,base*.49+.12),radius=.61*s
  const tri=k=>o.map((x,i)=>x+radius*(u[i]*cos(k*PI/8)+v[i]*sin(k*PI/8)))
  g.face(Array.from({length:16},(_,k)=>tri(k)),j%2?'HoneyGlass':'JewelGlass','ffeab1')
  g.hoop(o,radius,.093*s,u,v,trim,'Stone',16)
  g.hoop(p(0,R*1.006,o[2]),radius*.8,.04*s,u,v,gold,'Metal',16)
  for(const k of [0,4])g.bar(tri(k),tri(k+8),.061*s,.064*s,gold,'Metal')
  const x=cos(a+PI/count)*R,y=sin(a+PI/count)*R
  g.band(x,y,.48,.14*s,base-.66,trim,'Stone',8)
  g.drum(x,y,base-.57,.145*s,.27*s,.31,trim,'Stone',8)
 }
}
function copper(g,{trim,gold},options){
 const {R,N,count,s,base,rise,lean,carved,astral}=options
 // Derivatives include the lean and the convexity of each copper gore.
 const profile=(a,t,pad=0)=>{
  const b=t*1.49,k=1+.013*(1-cos(a*count)),radius=1.046*R*cos(b)
  const d=radius*k+pad,z=base+rise*sin(b),x=lean*t*t*(3-2*t)
  const rate=radius*.013*count*sin(a*count)
  const nx=d*cos(a)+rate*sin(a),ny=d*sin(a)-rate*cos(a)
  const nz=(d*k*1.046*R*1.49*sin(b)-nx*6*lean*t*(1-t))/(rise*1.49*cos(b))
  const n=[nx,ny,nz],p=[x+d*cos(a),d*sin(a),z]
  return {p,n}
 }
 const rows=20,chart=[0]
 for(let j=0;j<rows;j++){
  const t=j/rows,b=(j+1)/rows
  chart.push(chart[j]+hypot(R*1.046*(cos(1.49*t)-cos(1.49*b)),rise*(sin(1.49*t)-sin(1.49*b)))/3.8)
  for(let i=0;i<N;i++){
   const corners=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]]
   const pts=corners.map(([k,v])=>profile(k*tau/N,v/rows))
   const panel=Math.floor(i/6)
   const tints=astral?['95dcff','dfedff','bff4ec','bddeff']:['aabedb','c9d6de']
   const tint=carved?tints[panel%tints.length]:panel%2?'e8fcff':'fff5da'
   // Vary copper sheets only under the ribs. Whole-course shifts keep
   // the rolled horizontal seam level across adjacent panels.
   g.face(pts.map(p=>p.p),'Patina',tint,
    corners.map(([k,v])=>[k/6,chart[v]+(carved?(panel%4)*.25:0)]),pts.map(p=>p.n))
  }
 }
 if(carved)return crest(g,{trim,gold},options,profile,rows)
 for(let i=0;i<count;i++){
  const a=i*tau/count
  // A raised folded rib with darker shoulders and a polished crest.
  const spine=Array.from({length:rows+1},(_,j)=>{
   const t=j/rows,span=.018/(.46+.66*cos(t*1.49))
   return [[-1,-.028],[1,-.028],[1,.072],[0,.16],[-1,.072]].map(([u,v])=>profile(a+u*span,t,v*s).p)
  })
  // Tangent × radial points down. Reverse the section for an upward sweep.
  sweep(g,spine.map(q=>q.reverse()),gold,'Metal')
  const leaf=(x,y)=>profile(a+PI/count*(1+x),y,.055*s).p
  for(const side of [-1,1]){
   const points=[leaf(side*.95,.03),leaf(side*.42,.104),leaf(0,.236)]
   for(let j=1;j<points.length;j++)g.bar(points[j-1],points[j],.084*s,.099*s,gold,'Metal')
  }
  g.jewel(...leaf(0,.114),.17*s)
 }
 const z=base+rise*sin(1.49)
 g.drum(lean,0,z-.13,R*.157,R*.105,.34,gold,'Metal',16)
 g.band(lean,0,z+.2,.48*s,.57*s,trim,'Stone',12)
 g.drum(lean,0,z+.2+.56*s,.66*s,.16*s,.66*s,gold,'Metal',12)
 g.jewel(lean,0,z+.2+2*s,.72*s)
 g.hoop([lean,0,z+.2+2*s],1.07*s,.064*s,[1,0,0],[0,0,1],gold,'Metal')
 g.drum(lean,0,z+.2+2.98*s,.145*s,.012,.83*s,gold,'Metal',8)
}
// Tangent bays meet behind the engaged shafts. Rails, hood, shaft and
// the lantern's rib sit on the same meridian, even after a plan resize.
function light(g,K,R,count,base,astral,raised){
 const {trim,gold}=K
 const y=-.938*R,w=-2*y*Math.tan(PI/count),height=base-1.131
 const r=Math.min(w*.27,height*.319),rise=Math.min(r*1.38,height*.36)
 g.lancet(0,y,.716,w,height,r,.23,rise,astral?'warm':'cool',false,.317,height>2.72)
 const x=w/2,t=R/8,u=y-.153*t
 const post=(z,h,b,c,colour=trim,mat='Stone')=>g.drum(x,u,z,b*t,c*t,h,colour,mat,8)
 post(.637,.224,.386,.311)
 post(.84,.103,.349,.349,gold,'Metal')
 post(.92,base-1.809,.239,.206)
 post(base-.946,.224,.226,.37)
 post(base-.741,.097,.384,.384,gold,'Metal')
 post(base-.662,.298,.36,.482)
 if(!raised)return
 // Offset the pinnacle outside the copper. Each base is corbelled
 // back into its column and stops short of any external stair roof.
 const a=-PI/count,d=1.117*R
 const tip=(z,h,b,c,colour=trim,mat='Stone')=>g.drum(-sin(a)*d,-cos(a)*d,base+z*t,b*t,c*t,h*t,colour,mat,8)
 tip(-.643,.458,.069,.541)
 tip(-.196,.317,.524,.363)
 tip(.102,.123,.422,.422,gold,'Metal')
 tip(.209,.579,.316,.276)
 tip(.755,.127,.352,.352,gold,'Metal')
 tip(.856,1.265,.302,.044,astral?'176c7c':'594937','Metal')
 tip(2.095,.52,.116,.011,gold,'Metal')
}

function crest(g,{gold,trim},{s,count,base,rise,lean,astral},profile,rows){
 // Grow the rib in the surface normal, not radially. A radial offset
 // vanishes near the pole and pushes the seam back through the roof.
 const on=(a,t,depth)=>{
  const {p,n}=profile(a,t),k=s*depth/hypot(...n)
  return p.map((u,j)=>u+n[j]*k)
 }
 for(let i=0;i<count;i++){
  const a=i*tau/count
  const rib=section=>Array.from({length:rows+1},(_,j)=>{
   const t=j/rows
   return section.map(([u,v])=>on(a+u/(.39+.76*cos(t*1.49)),t,v))
  })
  sweep(g,rib([[-.026,-.049],[-.026,.051],[.026,.051],[.026,-.049]]),'754222','Metal')
  sweep(g,rib([[-.019,.026],[-.018,.14],[0,.193],[.018,.14],[.019,.026]]),gold,'Metal')
  for(const j of [4,9,14]){
   const b=j/rows
   const section=t=>[[-1,-.041],[-1,.183],[0,.22],[1,.183],[1,-.041]].map(([u,v])=>
    on(a+u*.031/(.39+.76*cos(t*1.49)),t,v))
   g.loft(section(b-.005),section(b+.005),'Metal',gold)
  }
  if(!astral)continue
  // One continuous mitred strip describes each raised petal. Under the
  // crest, the feet die into the next two meridians.
  const mid=a+PI/count
  const path=Array.from({length:17},(_,j)=>{
   const x=j/8-1
   return [mid+x*PI/count,.049+.161*(1-Math.abs(x))**1.87]
  })
  const rail=path.map(([angle,t],j)=>{
   const [a,b]=path[j-1]||path[j],[c,d]=path[j+1]||path[j]
   const u=(c-a)*6,v=(d-b)*rise*1.49/s,w=.046/hypot(u,v)
   return [[-1,-.025],[1,-.025],[1,.091],[-1,.091]].map(([q,h])=>
    on(angle-q*w*v/6,t+q*w*u*s/(1.49*rise),h))
  })
  sweep(g,rail,gold,'Metal')
  const [x,y,z]=on(mid,.083,.063)
  g.jewel(x,y,z,.146*s)
 }
 const z=base+rise*sin(1.49)
 const ring=(h,a,b,d,tint,mat='Metal')=>g.drum(lean,0,z+h*s,a*s,b*s,d*s,tint,mat,16)
 ring(-.122,1.473,1.211,.238,gold)
 ring(.101,1.236,.647,.269,'825732')
 ring(.354,.712,.696,.167,gold)
 ring(.507,.59,.53,.379,trim,'Stone')
 ring(.863,.732,.693,.145,gold)
 if(astral){
  g.jewel(lean,0,z+1.706*s,.659*s)
  for(let i=0;i<6;i++){
   const a=i*PI/3,x=lean+.598*s*cos(a),y=.598*s*sin(a)
   g.band(x,y,z+.986*s,.041*s,1.503*s,gold,'Metal',6)
  }
  ring(2.405,.742,.726,.193,gold)
  ring(2.581,.79,.141,.752,'267882')
 }else ring(.99,.647,.148,2.311,'594937')
 ring(3.267,.218,.244,.226,gold)
 ring(3.469,.212,.011,.846,gold)
}

function build({K,put},r,core,R,x,y,z,pitch){
 const key=core?[r.type,core.shape,R,r.floors,pitch,r.curve,r.apex]:[r.type,'terrace',R,pitch,r.apex]
 if(r.crownStyle&&r.crownStyle!=='classic')key.push(r.crownStyle)
 put('Roof','Cap@'+key,x,y,z,0,()=>K.shape(g=>cupola(g,K,r,core,R,pitch)))
 const {count,base,carved,astral}=dimensions(r,R,pitch)
 if(!carved)return
 for(let i=0;i<count;i++){
  const raised=i%2===0&&!core?.lookouts?.length&&!core?.turret
  put('Roof','DrumLight@'+[R,count,astral,raised],x,y,z,360*(i+.5)/count,()=>
   K.shape(g=>light(g,K,R,count,base,astral,raised)))
 }
}
module.exports={cupola,build,copper}
