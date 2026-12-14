// Projecting stonework in a wall's local frame. Local -Y faces the street.
const {moulding,pointed,foil}=require('./gothic.cjs')
const {PI,cos,sin}=Math
const pale='ffedcb',dark='987757',stone='Stone',metal='Metal'
const line=(n,point)=>Array.from({length:n+1},(_,i)=>point(i/n,i))

// Wrap each side of the projecting gallery in its own local plane.
function plane(g,x,y,a){
 const map=pts=>pts.map(([u,v,z])=>[x+cos(a)*u-sin(a)*v,y+sin(a)*u+cos(a)*v,z])
 return {loft:(a,b,...rest)=>g.loft(map(a),map(b),...rest),face:(p,...rest)=>g.face(map(p),...rest)}
}
function shaft(g,x,y,base,h,r,K){
 const {gold,trim}=K
 g.drum(x,y,base,r*1.03,r*.87,h,trim,stone,10)
 for(const [z,a,b,t] of [[0,1.67,1.67,.21],[.21,1.68,1.09,.138],[h-.34,1.02,1.69,.18],[h-.16,1.76,1.76,.16]]){
  g.drum(x,y,base+z,a*r,b*r,t,pale,stone,8,PI/8)
 }
 for(const z of [.342,h-.38])g.band(x,y,base+z,1.26*r,.055,gold,metal,10)
}
// Set back each arch by one order. Shafts are centred beneath the ribs.
function portal(g,K,r,top,rise,margin){
 const {trim,gold,C}=K,head=pointed(0,top-rise,r,rise,20)
 const wide=margin>.82,n=wide?3:2,t=wide?.14:.095
 const spring=top-rise
 for(let j=0;j<n;j++){
  const d=.121+j*t*1.25,y=-.226-j*.158
  moulding(g,line(20,(_,i)=>head(i,d)),y+.069,t*1.32,.24,j===1?dark:trim)
  moulding(g,line(20,(_,i)=>head(i,d-.01)),y-.166,t*.47,.047,j===1?gold:pale,false,j===1?metal:stone)
  for(const s of [-1,1]){
   const x=s*(r+d)
   shaft(g,x,y,0,spring,t*.83,K)
   g.box(x,y+.12,.012,t*1.37,.33,spring,trim)
  }
 }
 const b=r+.121+(n-1)*t*1.25,y=-.226-(n-1)*.158
 for(const s of [-1,1]){
  g.box(s*(r+b)*.5,y*.48,-.12,b-r+.34,-y+.55,.492,trim)
  if(!wide)continue
  const x=s*(b+.17)
  g.band(x,y,spring-.08,.211,.249,trim,stone,8)
  g.drum(x,y,spring+.169,.196,.07,rise*.51,trim,stone,8)
  g.drum(x,y,spring+.169+rise*.51,.093,.015,.285,gold,metal,6)
  // Suspended lanterns have a continuous arm back to the outer column.
  const z=Math.min(spring-.32,2.61)
  g.bar([s*b,y,z],[s*b,y-.56,z],.091,.09,C.edge,metal)
  g.drum(s*b,y-.54,z-.192,.178,.04,.202,C.edge,metal,8)
  g.band(s*b,y-.54,z-.484,.143,.299,'ffcf7a','Honey',8)
  g.drum(s*b,y-.54,z-.641,.031,.169,.171,gold,metal,8)
  for(let i=0;i<4;i++)g.band(s*b+.145*cos(i*PI/2),y-.54+.145*sin(i*PI/2),z-.51,.024,.34,C.edge,metal,5)
 }
 for(let j=2;j<=18;j+=2){
  const [x,z]=head(j,b-r)
  g.band(x,y-.221,z-.047,.054,.094,gold,metal,6)
 }
 const z=top+(b-r)*1.29
 g.prism([[-.142,z-.22],[.142,z-.22],[.235,z+.086],[0,z+.233],[-.235,z+.086]],y-.294,.41,trim)
 g.star(0,y-.303,z,.145)
}

function gallery(g,K,w,d){
 const {C,trim,gold}=K,h=w/2
 const n=Math.max(1,Math.round((w-.36)/2.33)),step=(w-.36)/n
 const front=-d+.18
 const deck=(z,inset)=>[[-h+inset,-d+inset,z],[h-inset,-d+inset,z],[h-inset,0,z],[-h+inset,0,z]]
 g.loft(deck(-.391,.173),deck(-.127,-.06),stone,trim)
 g.loft(deck(-.127,-.06),deck(-.076,-.06),stone,dark)
 g.loft(deck(-.076,0),deck(0,0),'Flags','f4dfba')
 function arcade(x,y,a,length){
  const p=plane(g,x,y,a),r=length*.5
  const curve=pointed(0,2.451,r,.863,16)
  moulding(p,line(16,(_,i)=>curve(i)),.134,.19,.257,trim)
  moulding(p,line(16,(_,i)=>curve(i,-.041)),-.124,.055,.062,gold,false,metal)
  for(const s of [-1,1]){
   const corner=line(8,(_,i)=>curve(s===1?i+8:8-i))
   // Follow the curve up to a continuous fascia without sealing the arch.
   for(let j=0;j<8;j++){
    const lo=corner[j],hi=corner[j+1]
    const q=[lo,hi,[hi[0],3.493],[lo[0],3.493]]
    if(s<0)q.reverse()
    const row=v=>q.map(([u,z])=>[u,v,z])
    p.loft(row(.096),row(-.096),stone,trim)
   }
   foil(p,s*r*.702,-.103,3.163,.132,dark)
  }
  const bar=(x,z,w,h,depth,col)=>{
   const rect=a=>[[x-w/2,-depth,a],[x+w/2,-depth,a],[x+w/2,depth,a],[x-w/2,depth,a]]
   p.loft(rect(z),rect(z+h),stone,col)
  }
  bar(0,0,length,.18,.103,trim)
  bar(0,.922,length,.152,.122,pale)
  bar(0,.866,length,.063,.104,dark)
  const m=Math.max(2,Math.round(length/.54))
  for(let i=0;i<m;i++){
   const dx=length/m,u=-r+(i+.5)*dx
   bar(u-dx*.5,.161,.081,.732,.089,trim)
   foil(p,u,.083,.52,Math.min(.251,dx*.472),pale)
   for(const s of [-1,1])bar(u,.507+s*.276,.068,.16,.067,trim)
  }
 }
 for(let i=0;i<=n;i++){
  const x=(i-n*.5)*step
  shaft(g,x,front,0,2.485,.135,K)
  if(i<n)arcade(x+step*.5,front,0,step)
  const section=(z,w,y)=>[[x-w,y,z],[x+w,y,z],[x+w,.064,z],[x-w,.064,z]]
  g.loft(section(-1.427,.143,-.232),section(-.387,.203,front),stone,trim)
  g.box(x,front*.49,-.485,.469,-front+.16,.197,pale)
  g.drum(x,front,-.723,.051,.187,.256,gold,metal,8)
 }
 for(const s of [-1,1]){
  arcade(s*(h-.18),front*.5,s*PI/2,-front)
  g.box(s*(h-.18),-.091,0,.241,.28,2.59,trim)
 }
 // A hipped canopy shares the main roof finish and has a separate soffit.
 const a=h+.238,b=-d-.183,q=Math.max(.24,a-1.43)
 const roof=[[-a,b,3.62],[a,b,3.62],[a,.028,3.62],[q,.028,4.554],[-q,.028,4.554],[-a,.028,3.62]]
 for(const ids of [[0,1,3,4],[1,2,3],[4,5,0]]){
  const p=ids.map(i=>roof[i])
  g.face(p,C.tile,C.roof)
  g.face(p.map(([x,y,z])=>[x,y,z-.125]).reverse(),'Chestnut','bd8555')
 }
 for(const [i,j] of [[0,1],[1,2],[5,0],[0,4],[1,3]]){
  g.bar(roof[i],roof[j],.145,.14,C.edge,'Chestnut')
  g.bar(...[i,j].map(k=>roof[k].map((v,t)=>t===2?v+.078:v)),.066,.045,gold,metal)
 }
 g.box(0,front,3.46,w,.32,.142,trim)
}

// An upper bartizan sits on an angled stone bracket. Each lantern is a
// hollow arcade with a solid back against the host tower and a swept cap.
function bartizan(g,K,r,radius,rank,pitch){
 const {trim,gold,C}=K,rock=r.stone==='ashlar'?'Quarry':'Freestone'
 const p=radius,rot=PI/8,z=[2.91,1.12,.07][rank],base=-2.44
 const band=(a,b,u,v=u,col=trim,mat=stone)=>g.drum(0,0,a,p*u,p*v,b-a,col,mat,8,rot)
 // The inner edge runs into the arris, but stays outside the room.
 const rim=(h,d,dy)=>line(7,(_,i)=>[cos(rot+i*PI/4)*p*d,sin(rot+i*PI/4)*p*d+p*dy,h])
 g.loft(rim(-4.86,.228,.91),rim(-3.048,1.052,0),stone,trim)
 g.loft(rim(-4.42,.464,.692),rim(-4.28,.495,.666),stone,pale)
 band(-3.05,-2.91,1.042,1.095)
 band(-2.91,-2.64,1.097,1.097,pale)
 band(-2.64,base,1.078,.974)
 band(base,z,.975,.975,C.stone,rock)
 for(const h of [base+.08,z-.382]){
  band(h,h+.211,1.055,1.055)
  band(h+.207,h+.262,1.069,1.069,gold,metal)
 }
 // Recessed blind lancets beneath the open belfry.
 const eave=z+2.74
 for(let i=0;i<8;i++){
  const a=i*PI/4,point=(d,h)=>[d*sin(a),-d*cos(a),h]
  const x=sin(a+rot)*p*.926,y=-cos(a+rot)*p*.926
  const q=plane(g,...point(.91*p,0).slice(0,2),a)
  if(i<3||i>5){
   const arc=pointed(0,z-.951,p*.183,.386,8)
   const low=Math.max(base+.533,z-2.76)
   const path=[[-p*.183,low],...line(8,(_,j)=>arc(j)),[p*.183,low]]
   q.face(path.slice().reverse().map(([u,h])=>[u,-.011,h]),'Pigment',C.edge)
   moulding(q,path,.011,.073,.083,trim)
   g.bar(point(.943*p,low),point(.943*p,z-.83),.026,.027,gold,metal)
  }
  shaft(g,x,y,z,2.012,.081*p,K)
  const arc=pointed(0,z+2,p*.357,.577,8)
  moulding(plane(g,...point(.855*p,0).slice(0,2),a),line(8,(_,j)=>arc(j)),.126,.138,.256,trim)
 }
 band(z-.11,z+.077,1.018,1.068)
 band(eave-.299,eave-.097,1.027,1.15)
 band(eave-.099,eave+.042,1.154,1.154,C.edge,'Chestnut')
 g.band(0,0,z+.04,.046,2.484,gold,metal,6)
 g.drum(0,0,z+.645,.285,.14,.876,gold,metal,8)
 g.band(0,0,z+.59,.26,.203,'ffcc76','Honey',8)
 const H=p*[5.84,4.56,3.58][rank]*pitch/47,unit=require('./campus-uv.cjs').repeats[C.tile]
 let v=0
 const size=t=>.048+1.226*(1-t)**(1+r.curve*.008)
 for(let j=0;j<10;j++){
  const a=size(j/10),b=size((j+1)/10),d=p*sin(rot)/unit
  const bot=rim(eave+j*H/10,a,0),top=rim(eave+(j+1)*H/10,b,0)
  const next=v+Math.hypot(H/10,(a-b)*p*cos(rot))/unit
  for(let i=0;i<8;i++){
   const k=(i+1)%8
   g.face([bot[i],bot[k],top[k],top[i]],C.tile,C.roof,[[-d*a,v],[d*a,v],[d*b,next],[-d*b,next]])
   g.bar(bot[i],top[i],.059,.058,C.edge,metal)
  }
  v=next
 }
 g.drum(0,0,eave+H-.113,.181,.045,.651,gold,metal,8)
 if(!rank)g.pennant(0,0,eave+H+.23,.779)
}
// Take the highest suitable corners before adding finials. Spacing by
// angle keeps low and high satellites legible in the same silhouette.
function cluster(out,r,core,avoid,pitch){
 const {put,K}=out,{polygon,N,R}=core
 if(r.cluster==='none')return
 const free=polygon.map((_,i)=>i).filter(i=>!avoid.has(i))
 const chosen=[]
 for(const [rank,theta] of (r.cluster==='pair'?[.82,.29]:[.82,.19,.53]).entries()){
  const target=(r.apex==='west'?1-theta:theta)*N-.5
  const score=i=>Math.abs(Math.sin(PI*(target-i)/N))
  free.sort((a,b)=>score(a)-score(b))
  const i=free.shift()
  if(i===undefined)break
  chosen.push(i)
  const [x,y]=polygon[i],a=2*PI*(i+.5)/N
  const p=Math.min(1.78,R*[.245,.211,.185][rank]),offset=.949*p
  put('Roof','Satellite@'+[rank,p,r.curve,pitch],x+sin(a)*offset,y-cos(a)*offset,r.floors*5,a*180/PI,
   ()=>K.shape(g=>bartizan(g,K,r,p,rank,pitch)))
 }
 return chosen
}
module.exports={portal,gallery,cluster}
