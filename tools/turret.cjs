// Projecting oriel tower. The neck stops underneath the host eave. The
// polygonal room and its independent bell-shaped spire start beyond it.
const {geometry}=require('./mesh.cjs')
const {section,sweep:timber,steps,arc}=require('./timber.cjs')
const profile=[[-.72,-.59],[-1,-1.13],[-1,-1.86],[-.48,-2.38],[.48,-2.38],[1,-1.86],[1,-1.13],[.72,-.59]]
function turret(e,index,surfaces,put,loft,recipe){
 const g=geometry(surfaces)
 const {use,bar,face,loft:sweep,oak,beam,tile}=g
 const {a,b,f}=e,tx=(b[0]-a[0])/2,ty=(b[1]-a[1])/2
 const P=(x,y,z)=>[a[0]+tx*(x+1)-ty*y,a[1]+ty*(x+1)+tx*y,recipe.storeyHeight*f+z]
 const id=s=>['Turret'+s,f,e.x,e.y,e.side].join('/')
 const start=(s,g)=>{const n='Turret'+index+s;use(n);put(g,n,0,0,0,0,id(s))}
 const {glazing:glass,postWidth,studWidth,braceBend,postBend,girderWidth,beamBend,timberVariation}=require('./components.cjs').settings(recipe,id('Room'))
 const ring=(k,z)=>profile.map(([x,y])=>P(x*k,(y+1.47)*k-1.47,z))
 const ledge=(s,z,t,h,col,mat='Oak')=>sweep(ring(s,z),ring(t,h),mat,col)
 const amount=timberVariation/100
 const wall=recipe.storeyHeight+.33+(loft?.92:0)
 start('Room','Floor'+f)
 ledge(.84,-.44,1,-.158,'dabb93','Stone')
 ledge(1.046,-.16,1.046,0,beam)
 ledge(1.065,-.211,1.065,-.153,'d49b5d')
 const deck=z=>[P(-.75,-.63,z),P(.75,-.63,z),P(.75,0,z),P(-.75,0,z)]
 sweep(deck(-.19),deck(-.001),'Oak','c78a57')
 sweep(deck(2.335),deck(2.43),'Oak',beam)
 for(const s of [-1,1]){
  bar(P(.702*s,-.63,1.17),P(.702*s,-.035,1.17),.114,2.34,'ffe2bb','Plaster')
  bar(P(.78*s,-.06,-1.22),P(.78*s,-1.82,-.398),.17,.196,oak)
  bar(P(.78*s,-.06,-.39),P(.78*s,-1.82,-.39),.195,.19,beam)
  bar(P(.78*s,-.07,-1.35),P(.78*s,-.07,-.13),.188,.164,beam)
 }
 // Separate the clerestory, spandrels and transoms. Keep the first
 // windows at eye height and size extra registers from the free wall.
 const head=wall-.138,height=head-2.06
 const tiers=Math.max(1,Math.ceil(height/1.67))
 const rails=Array.from({length:tiers+1},(_,i)=>2.06+i*height/tiers)
 // A radial bow must leave timber visible on both sides of the infill,
 // even when the face width is turned down. Keep the shoulders under the belt.
 const width=Math.max(.132,postWidth*.0066),depth=Math.max(.098,width*.53)
 const belt=Math.max(.89,Math.min(1.33,girderWidth/24))
 const light=(q,len,lo,hi,upper)=>{
  if(glass!=='open')require('./glass.cjs').paneFace({face},[q(0,lo),q(len,lo),q(len,hi),q(0,hi)],glass)
  bar(q(len/2,lo),q(len/2,hi),.091,.068,oak)
  if(!upper)bar(q(0,1.65),q(len,1.65),.085,.064,oak)
  else for(const s of [-1,1]){
   const mid=(hi+lo)/2
   bar(q(len/2,hi-.08),q(len/2+s*(len/2-.045),mid),.078,.056,oak)
   bar(q(len/2+s*(len/2-.045),mid),q(len/2,lo+.08),.078,.056,oak)
  }
 }
 // The belt wraps the outside only. A solid polygon here would cap the
 // room, obstructing the clerestory when viewed from below.
 for(const h of rails.slice(0,-1)){
  const band=[[1.029,-.135],[1.151,-.09],[1.151,.064],[1.167,.084],[1.167,.116],[1.029,.134]]
  // Matched corners and caulked top and bottom returns. Run the
  // grain along the board, including over the shallow camber.
  for(let i=0;i<8;i++){
   const [x,y]=profile[i],[a,b]=profile[(i+1)%8],len=Math.hypot(a-x,b-y)
   const bend=t=>-beamBend*.0037*arc(t)
   const at=(t,k,z)=>P((x+(a-x)*t)*k,(y+(b-y)*t+1.47)*k-1.47,h+z*belt+bend(t))
   const n=beamBend?6:1
   for(let j=1;j<band.length;j++)for(let m=0;m<n;m++){
    const l=m/n,r=(m+1)/n
    face([at(l,...band[j-1]),at(r,...band[j-1]),at(r,...band[j]),at(l,...band[j])],
     'Oak',j===4?'eab15d':j===2?beam:'c88d53',[[0,l*len/2],[0,r*len/2],[.18,r*len/2],[.18,l*len/2]])
   }
   if(recipe.storybook&&i!==7){
    // Housed studs pin the belt through to its rail.
    for(const t of [.185,.815]){
     const pin=(k,w)=>steps(8,u=>at(t+w*Math.cos(u*2*Math.PI)/len,k,-.012+w*Math.sin(u*2*Math.PI)/belt)).slice(1)
     sweep(pin(1.139,.037),pin(1.167,.035),'Metal','674335')
     sweep(pin(1.164,.027),pin(1.182,.022),'Metal','edb458')
    }
   }
  }
 }
 for(let i=0;i<8;i++){
  const [x,y]=profile[i],[u,v]=profile[(i+1)%8],len=Math.hypot(u-x,v-y)
  const q=(d,z)=>P(x+(u-x)*d/len,y+(v-y)*d/len,z)
  const panel=(l,r,h,t,col='ffe0aa')=>bar(q(l,(h+t)*.5),q(r,(h+t)*.5),.104,t-h,col,'Plaster')
  const points=[0,...rails.slice(0,-1),wall-.066]
  for(let j=1;j<points.length;j++){
   const low=points[j-1]+(j===1?0:.045),high=points[j]-(j===points.length-1?0:.045)
   const rings=steps(8,t=>{
    const k=1+postBend*.0031*arc(t),flare=1+(.10+amount*.168)*(2*t-1)**4
    const halfWidth=width*.5*flare,halfDepth=depth+.012*arc(t)
    return section(Math.max(halfWidth,Math.abs(x)*halfDepth),
     Math.max(halfWidth,Math.min(1,Math.abs(y+1.47)*1.14)*halfDepth)).map(([a,b])=>
     P(x*k+a,(y+1.47)*k-1.47+b,low+(high-low)*t))
   })
   timber(g,rings,beam,'Oak',recipe.storybook)
  }
  if(i===7){panel(0,len,2.33,wall);continue}
  light(q,len,.86,2.045,false)
  panel(0,len,.001,.865)
  for(const h of [.856,...rails])bar(q(0,h),q(len,h),width+.024,h===.856?.136:.178,oak)
  panel(0,len,head+.034,wall)
  for(let j=0;j<tiers;j++){
   const lo=rails[j],hi=rails[j+1]
   if(j===tiers-1&&tiers>1&&i>0&&i<6){
    light(q,len,lo,hi,true)
    continue
   }
   panel(0,len,lo+.043,hi-.043)
   // Horizontal end cuts bury the short braces in both rails. Use
   // opposed pairs around the seven exposed faces.
   const w=Math.min(studWidth*.0045,len*.114)
   const flip=(i+j)%2,margin=Math.max(width*.69,w*1.89)
   const cuts=steps(9,t=>{
    const station=margin+(len-2*margin)*t-Math.min(len*.14,.116)*braceBend/24*arc(t)
    const x0=flip?len-station:station,z=lo+.032+t*(hi-lo-.064)
    return section(w*(1+amount*.177*(2*t-1)**4),.068).map(([s,d])=>
     P(x+((u-x)*(x0+s)-(v-y)*d)/len,y+((v-y)*(x0+s)+(u-x)*d)/len,z))
   })
   timber(g,cuts,oak,'Oak',recipe.storybook)
  }
 }
 start('Spire','Roof')
 ledge(1,wall-.12,1.12,wall+.05,'a26640')
 ledge(1.114,wall+.05,1.114,wall+.113,'b89249','Metal')
 const bands=[[1.117,.113],[.89,.34],[.674,.658],[.35,1.52],[.081,2.66]]
 for(let i=1;i<bands.length;i++){
  const [s,h]=bands[i-1],[t,k]=bands[i],a=ring(s,wall+h),b=ring(t,wall+k)
  for(let j=0;j<8;j++){
   const n=(j+1)%8
   face([a[j],a[n],b[n],b[j]],'Slates',tile,[[-s*.216,h/2],[s*.216,h/2],[t*.216,k/2],[-t*.216,k/2]])
   bar(a[j],b[j],.041,.049,'c69a54','Metal')
  }
 }
 for(const [l,h,r,t] of [[.092,2.65,.114,2.77],[.114,2.77,.061,2.87],[.061,2.87,.125,2.99],[.125,2.99,.055,3.08],[.055,3.08,.007,3.37]])
  ledge(l,wall+h,r,wall+t,'ddad50','Metal')
 return {floor:f,origin:P(0,0,0),axis:[tx,ty],profile,rails}
}
module.exports={turret}
