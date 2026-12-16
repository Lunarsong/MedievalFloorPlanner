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
 g.drum(x,y,base+.207,r*1.03,r*.87,h-.47,trim,stone,10)
 for(const [z,a,b,t] of [[0,1.67,1.67,.21],[.21,1.68,1.09,.138],[h-.34,1.02,1.69,.175],[h-.165,1.76,1.76,.165]]){
  g.drum(x,y,base+z,a*r,b*r,t,pale,stone,8,PI/8)
 }
 for(const z of [.342,h-.38])g.band(x,y,base+z,1.26*r,.055,gold,metal,10)
}
// Bundled doorway shafts carry one long, scallop-ended capital.
// Wrapping the ends in one course keeps neighbouring abaci from
// laying two top faces over the same stones at the spring line.
function bundle(g,K,s,r,spring,t,n){
 const a=[s*(r+.121),-.226],b=[a[0]+s*(n-1)*t*1.25,a[1]-(n-1)*.158]
 const angle=Math.atan2(b[1]-a[1],b[0]-a[0]),radius=.83*t
 const section=(h,k)=>[b,a].flatMap(([x,y],j)=>line(4,(_,i)=>{
  const u=angle+PI*(j-.5+i/4)
  return [x+radius*k*cos(u),y+radius*k*sin(u),spring+h]
 }))
 for(const [h,k,z,l,c,m] of [
  [-.392,1.087,-.355,1.26,K.gold,metal],
  [-.355,1.26,-.312,1.26,K.gold,metal],
  [-.312,1.19,-.154,1.74,pale,stone],
  [-.154,1.74,0,1.74,pale,stone]
 ])g.loft(section(h,k),section(z,l),m,c,false)
 g.face(section(-.392,1.087).reverse(),metal,K.gold)
 g.face(section(0,1.74),stone,pale)
 for(let j=0;j<n;j++){
  const x=a[0]+s*j*t*1.25,y=a[1]-j*.158
  g.drum(x,y,.364,radius,radius*.903,spring-.75,K.trim,stone,10)
  g.box(x,y+.12,.046,t*1.231,.33,spring-.283,K.trim)
 }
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
 }
 const b=r+.121+(n-1)*t*1.25,y=-.226-(n-1)*.158
 for(const s of [-1,1]){
  bundle(g,K,s,r,spring,t,n)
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
  if(C.rock==='Limestone')return require('./procession.cjs').rail(p,length,trim,gold)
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

// The belfry springs from a sealed ceiling over the walkable chamber.
// Narrow the lantern above the weathering so it clears the host eaves.
function lantern(g,K,r,radius,rank,pitch){
 const {trim,gold,C}=K,p=radius*.719,rot=PI/8,z=[1.56,.89,.41][rank]
 const band=(a,b,u,v=u,col=trim,mat=stone)=>g.drum(0,0,a,p*u,p*v,b-a,col,mat,8,rot)
 const rim=(h,d)=>line(7,(_,i)=>[cos(rot+i*PI/4)*p*d,sin(rot+i*PI/4)*p*d,h])
 band(-.77,-.59,1.534,1.578)
 band(-.59,-.506,1.59,1.59,gold,metal)
 band(-.51,-.346,1.598,1.598,pale)
 band(-.346,.047,1.606,1.06,C.roof,C.tile)
 band(.047,z,1.038,1.038,C.stone,C.rock)
 band(.043,.138,1.104,1.104)
 const eave=z+2.74
 for(let i=0;i<8;i++){
  const a=i*PI/4,point=(d,h)=>[d*sin(a),-d*cos(a),h]
  const x=sin(a+rot)*p*.926,y=-cos(a+rot)*p*.926
  if(z>.6)foil(plane(g,...point(.961*p,0).slice(0,2),a),0,.01,z/2,.199*z,trim)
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
  const bot=rim(eave+j*H/10,a),top=rim(eave+(j+1)*H/10,b)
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
module.exports={portal,gallery,lantern,shaft}
