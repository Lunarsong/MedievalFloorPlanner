// Cut repeated lights to the *clear* face width. Long straight faces
// get multiple bays. Portal faces reserve the central bay for a passage.
const {repeats}=require('./campus-uv.cjs')
function doorway(w,mode){
 const {span}=division(w,mode,true)
 return Math.min(span/2-.42,1.24)
}
function division(w,mode,central){
 let count=Math.max(1,Math.round(w/(mode==='great'?4.58:4.03)))
 if(central&&count%2===0)count+=w/count>4.6?1:-1
 return {count,span:w/count}
}
// Mitre the outside ends of a course. Interior divisions stay square
// and the unoccupied space through a doorway stays exactly the same.
function course(g,left,right,N,w,z,h,a,b,col){
 const slope=Math.tan(Math.PI/N)
 const l=y=>left<=-w/2+1e-6?left+y*slope:left
 const r=y=>right>=w/2-1e-6?right-y*slope:right
 const line=t=>[[l(a),a,t],[r(a),a,t],[r(b),b,t],[l(b),b,t]]
 g.loft(line(z),line(z+h),'Stone',col)
}
function wall(g,K,w,mode,door,blocked,N,warm,balcony=false,lookout=false){
 const {trim}=K
 const {count,span}=division(w,mode,door||blocked)
 for(let j=0;j<count;j++){
  const x=span*(j+.5)-w/2,center=Math.abs(x)<.01
  const entry=door&&center,blind=blocked&&center&&!entry
  const r=Math.min(span*.5-.51,mode==='great'?1.73:mode==='lancet'?.91:.215)
  if(entry){
   const h=lookout?3.74:balcony?3.97:5
   g.lancet(x,0,0,span,h,lookout?.644:doorway(w,mode),0,lookout?.944:balcony?1.12:1.34)
   if(lookout){
    // A smaller order faces into the upper hall and frames the view
    // of the hanging light. Both shafts land beyond the clear opening.
    const {moulding,pointed}=require('./gothic.cjs')
    const spring=h-.58-.944,arc=pointed(x,spring-.032,.872,1.22,16)
    for(const s of [-1,1]){
     const u=x+s*.872
     require('./gothic-work.cjs').shaft(g,u,.59,0,spring-.072,.086,K)
     // An octagonal neck, splayed abacus and fillet carry both
     // orders of the arch, including the projecting gold bead.
     g.drum(u,.59,spring-.092,.155,.192,.069,trim,'Stone',8,Math.PI/8)
     g.box(u,.59,spring-.035,.388,.388,.059,'eed7aa')
     g.box(u,.59,spring+.024,.352,.352,.032,trim)
    }
    for(const [offset,width,y,tint,mat] of [[0,.17,.678,trim,'Stone'],[.078,.042,.709,K.gold,'Metal']]){
     moulding(g,Array.from({length:17},(_,i)=>arc(i,offset)),y,width,.194,tint,false,mat)
    }
    g.prism([[-.066,3.29],[.066,3.29],[.145,3.554],[0,3.714],[-.145,3.554]],.428,.295,'f6dfb8')
    g.drum(x,.727,3.443,.06,.008,.134,K.gold,'Metal',8)
   }
   if(h<5)g.wall([[x-span/2,h],[x+span/2,h],[x+span/2,5],[x-span/2,5]],0,.44)
  }
  else{
   if(blind)g.wall([[x-span/2,0],[x+span/2,0],[x+span/2,5],[x-span/2,5]],0,.44)
   else{
    const sill=mode==='slit'?1.39:mode==='great'?.78:1.05
    g.lancet(x,0,0,span,5,r,sill,Math.min(1.53,.59+.66*r),warm?'warm':'cool')
    if(r>1.07)for(const s of [-1,1]){
     const u=x+s*(r+.32)
     g.band(u,-.082,.46,.103,2.30,trim,'Stone',8)
     g.drum(u,-.082,2.74,.102,.173,.18,trim,'Stone',8)
     g.band(u,-.082,.415,.156,.22,trim,'Stone',8)
    }
   }
   const base=(...args)=>course(g,x-span/2,x+span/2,N,w,...args)
   base(-.06,.438,-.28,.43,trim)
   base(.378,.098,-.3265,-.0855,'ecdbbf')
   base(.012,.181,.3775,.5225,'d2b791')
  }
  if(j){
   const u=x-span/2
   g.drum(u,-.049,0,.268,.178,4.67,trim,'Stone',8)
   g.band(u,-.068,4.46,.302,.271,trim,'Stone',8)
   g.band(u,-.09,0,.331,.56,trim,'Stone',8)
  }
 }
 cap(g,K,w,N)
}
// Painted wing openings share the same mitred course as the solid faces.
function cap(g,{trim},w,N){
 const mould=(...args)=>course(g,-w/2,w/2,N,w,...args)
 mould(4.702,.283,-.252,.472,trim)
 mould(4.606,.106,-.31,-.067,'dbc7a7')
 mould(4.585,.159,.31,.57,trim)
}

// The setbacks are shared between successive storeys. An inclined
// weathering stone drains each step, with a drip lip below its nose.
function pier(g,K,r,f,pinnacle){
 const {trim,gold,C}=K,rock=r.stone==='ashlar'?'Quarry':'Freestone'
 const section=(z,b,d)=>{
  const c=Math.min(.116,b*.3)
  return [[-b+c,-d,z],[b-c,-d,z],[b,-d+c,z],[b,.27,z],[-b,.27,z],[-b,-d+c,z]]
 }
 const stage=t=>[.358+.216*(1-t),.65+1.11*(1-t)]
 const cut=(a,b,w,d,u=w,v=d,col=trim,mat='Stone')=>g.loft(section(a,w,d),section(b,u,v),mat,col)
 const [w,d]=stage(f/r.floors),[u,v]=stage((f+1)/r.floors)
 const prev=f?0:-.35
 cut(prev,.37,w+.072,d+.08)
 cut(.37,.59,w+.072,d+.08,w,d)
 cut(.59,3.47,w,d,w,d,C.stone,rock)
 cut(.54,.627,w+.035,d+.054,w+.025,d+.039,'e7d2b5')
 // Recessed shield in the broad foot, with a bevel and cast boss.
 if(!f){
  const shield=(y,s)=>[[0,-.39],[.265,-.11],[.29,.26],[0,.353],[-.29,.26],[-.265,-.11]].map(([x,z])=>[x*s,y,2.79+z*s])
  g.loft(shield(-d+.018,1),shield(-d-.109,.913),'Stone',trim)
  g.loft(shield(-d-.107,.8),shield(-d-.133,.754),'Pigment',C.cloth)
  g.star(0,-d-.143,2.8,.16)
 }
 cut(3.47,3.578,w+.058,d+.088)
 cut(3.578,3.712,w+.093,d+.113,w+.093,d+.113,'ead5ae')
 cut(3.712,4.43,w+.093,d+.113,u,v)
 cut(4.43,5,u,v,u,v,C.stone,rock)
 for(const s of [-1,1]){
  const x=s*(w-.137)
  g.band(x,-d,.59,.085,2.77,trim,'Stone',8)
  g.drum(x,-d,3.36,.089,.138,.111,trim,'Stone',8)
 }
 if(f!==r.floors-1)return
 cut(5,5.22,u+.056,v+.055)
 cut(5.22,5.56,u+.056,v+.055,.239,.4)
 if(!pinnacle)return
 const y=-.495
 g.band(0,y,5.16,.36,1.32,trim,'Stone',8)
 for(const a of [0,1,2,3]){
  const x=.329*Math.sin(a*Math.PI/2),b=y-.329*Math.cos(a*Math.PI/2)
  g.drum(x,b,5.385,.115,.067,.923,trim,'Stone',6)
 }
 g.band(0,y,6.305,.455,.202,trim,'Stone',8)
 g.drum(0,y,6.505,.451,.054,1.56,C.roof,C.tile,8)
 for(let i=0;i<3;i++)g.band(0,y,6.858+.37*i,.402-.098*i,.072,trim,'Stone',8)
 g.drum(0,y,8.016,.155,.02,.375,gold,'Metal',6)
}

function roof(g,K,r,core,pitch){
 const {R,polygon:p,N}=core,{C,trim,gold}=K
 const lean=r.apex==='west'?-.24:r.apex==='east'?.24:0
 const offset=t=>lean*R*t*t*(3-2*t)
 const ring=(s,z,t=0)=>p.map(([x,y])=>[s*x+offset(t),s*y,z])
 const band=(a,b,d,e,col=trim,mat='Stone')=>g.loft(ring(1+d/R,a),ring(1+e/R,b),mat,col)
 band(-.28,.053,.071,.272)
 band(.053,.207,.279,.279)
 band(.207,.433,.279,.076)
 if(['crown','drum'].includes(r.type)){
  band(.433,.496,.06,.06,'e0c5ad','Flags')
  for(let i=0;i<N;i++){
   const a=p[i],b=p[(i+1)%N],d=Math.hypot(b[0]-a[0],b[1]-a[1])
   const n=Math.round(d/1.61),t=d/n
   const box=(c,w,z,h,l,col)=>{
    const u=(b[0]-a[0])/d,v=(b[1]-a[1])/d
    const q=j=>[[-w/2,-.16],[w/2,-.16],[w/2,l-.16],[-w/2,l-.16]].map(([x,y])=>[a[0]+u*(x+c)-v*y,a[1]+v*(x+c)+u*y,j])
    g.loft(q(z),q(z+h),'Stone',col)
   }
   box(d/2,d,.435,.568,.655,trim)
   box(d/2,d,.925,.103,.715,'e7d4b5')
   g.band(...a,.421,.345,.612,trim,'Stone',8)
   for(let j=0;j<n;j++){
    box(t*(j+.5),t*.578,1,.787,.655,trim)
    box(t*(j+.5),t*.61,1.702,.106,.714,'d7c3a6')
    box(t*(j+.5),t*.64,1.802,.123,.757,'ead9bf')
    box(t*(j+.5),.324,-.618,.749,.423,'ddc7a7')
   }
  }
  g.pennant(0,0,.49,1.4)
  return
 }
 const dome=r.type==='dome',height=(dome?R*1.42:1.56*R+r.floors*1.62)*pitch/47
 const unit=repeats[C.tile]||3.7,steps=14
 const courses=Array(N).fill(0)
 const profile=t=>dome?[.052+1.016*Math.cos(Math.PI*.5*t),.467+height*Math.sin(Math.PI*.5*t)]:
  [.035+1.037*(1-t)**(1+r.curve*.006),.467+height*t]
 band(.433,.468,.072*R,.072*R,C.roof,C.tile)
 for(let j=0;j<steps;j++){
  const [a,z]=profile(j/steps),[b,h]=profile((j+1)/steps),bottom=ring(a,z,j/steps),top=ring(b,h,(j+1)/steps)
  for(let i=0;i<N;i++){
   const k=(i+1)%N,pts=[bottom[i],bottom[k],top[k],top[i]]
   // Unroll each trapezoid with its slant length. Carry phase across
   // horizontal joints even where the slope changes rapidly.
   const dx=p[k][0]-p[i][0],dy=p[k][1]-p[i][1],w=Math.hypot(dx,dy)
   const depth=Math.abs(p[i][0]*dy-p[i][1]*dx)/w
   const v=courses[i],q=v+Math.hypot(h-z,(a-b)*depth)/unit
   courses[i]=q
   g.face(pts,dome?'Metal':C.tile,dome?(i%2?'448e87':'4d9b91'):C.roof,[[-a*w/2/unit,v],[a*w/2/unit,v],[b*w/2/unit,q],[-b*w/2/unit,q]])
   const radius=.094+.039*a
   if(!j)g.bar(bottom[i],bottom[k],.18,.18,C.edge,'Chestnut')
   g.bar(bottom[i],top[i],radius,radius,dome?gold:C.edge,'Metal')
   if(!(j%4))g.band(...bottom[i],radius*.97,.105,gold,'Metal',8)
  }
 }
 const [s,z]=profile(1),x=offset(1)
 g.loft(ring(s,z,1),ring(s*.84,z+.28,1),'Metal',gold)
 g.drum(x,0,z+.272,R*s*.84,.133,.62,trim,'Stone',8)
 g.band(x,0,z+.88,.257,.22,gold,'Metal',8)
 if(dome){
  g.jewel(x,0,z+1.94,.86)
  g.hoop([x,0,z+1.98],1.19,.067,[1,0,0],[0,0,1])
 }else g.pennant(x,0,z+1,1.16)
}
module.exports={wall,pier,roof,doorway,cap}
