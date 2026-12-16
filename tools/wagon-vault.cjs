// A timber barrel over a rectangular hall. The inner planks, ribs,
// purlins and window heads all use the same circular section in metres.
const {sweep,section}=require('./timber.cjs')
const {sin,cos,asin,hypot}=Math
const styles={painted:'Painted timber vault',oak:'Oak wagon vault'}
const sides=[-1,1],wood='Chestnut',metal='Metal'
function order({R,D,x},H,style){
 const half=R-.22,drop=Math.min(3.8,H*.207,half*.315)
 const radius=(half*half+drop*drop)/(2*drop)
 const angle=asin(half/radius),axis=H-.18-radius
 const bed=H-.18-drop,at=u=>asin(u/radius)
 const count=Math.floor((D-4)/4.5)
 const headroom=(mid,rot,r,rise,grand)=>{
  // End windows sit below a shallow end rib. On the long walls the
  // cornice and projecting corbels must clear the whole arch moulding.
  const u=Math.min(half,Math.abs(mid[0]-x)+r+.31)
  const limit=rot%180?bed-2.26:axis+radius*cos(at(u))-1.091
  return Math.min(H,Math.floor((limit+(grand?.88:.58))*100)/100)
 }
 return {R,D,H,style,radius,angle,axis,bed,at,count,headroom,
  lampZ:Math.min(5.78,H*.411),scale:Math.min(1,H/14)}
}
function colours(K,style){
 return style==='painted'?
  {frame:'087578',dark:'144952',light:'31ada0',gold:K.gold,paint:'Pigment'}:
  {frame:'da945c',dark:'975b3c',light:'f0be82',gold:'cc9552',paint:wood}
}
// Positive depth goes into the room. The grain of each board runs
// parallel to the ridge, including on both of its planed edges.
function lining(g,K,v){
 const {R,D,radius,angle,axis,bed,style}=v
 const {frame,dark,light,gold,paint}=colours(K,style)
 const end=D-.216
 const n=2*Math.ceil(radius*angle/.35)
 const chart=(a,d,y)=>[(radius-d)*sin(a),y,axis+(radius-d)*cos(a)]
 const timber=['e6a165','edab78','de915e','efac75','e49a61','f3b37c','eaa068']
 for(let j=0;j<n;j++){
  const a=(j*2/n-1)*angle,b=((j+1)*2/n-1)*angle
  const cut=.012/radius
  const board=[[a,-.011],[a+cut,.012],[b-cut,.012],[b,-.011]]
  for(let k=0;k<3;k++){
   const [s,h]=board[k],[t,z]=board[k+1]
   const points=[chart(s,h,-end),chart(s,h,end),chart(t,z,end),chart(t,z,-end)]
   const u=radius*(s+angle),w=u+hypot(points[0][0]-points[3][0],points[0][2]-points[3][2])
   g.face(points,wood,k===1?timber[j%timber.length]:'ac673c',
    [[u,-end],[u,end],[w,end],[w,-end]].map(([a,b])=>[a/.75,b/2]))
  }
 }
 const bays=Math.max(4,Math.round(radius*angle/2))
 const run=(a,w,h,d,tint,mat)=>{
  const p=y=>section(h/2,w/2).map(([z,u])=>{
   const [x,,b]=chart(a,d-z,y)
   return [x+u*cos(a),y,b-u*sin(a)]
  })
  sweep(g,[p(-end),p(end)],tint,mat)
 }
 for(let j=1-bays;j<bays;j++){
  const a=j*angle/bays
  run(a,j?.166:.337,.194,.074,frame,paint)
  run(a,j?.037:.061,.035,.175,gold,metal)
 }
 // The cornice projects past the wall reveals to receive the ribs.
 for(const s of sides){
  const rail=(d,w,h,z,tint,mat)=>{
   const p=y=>section(h/2,w/2).map(([v,u])=>[s*(R-d)+u,y,bed+z+v])
   sweep(g,[p(-end),p(end)],tint,mat)
  }
  rail(.638,.92,.683,-.031,dark,paint)
  rail(.745,1.014,.106,.031,light,paint)
  rail(.689,1.086,.071,-.293,gold,metal)
  rail(.628,.754,.27,-.468,frame,paint)
 }
}
// Two concentric bows are braced by short uprights, with pierced
// roundels at the crown and shoulders. The inner rail meets each
// springer on a vertical cut rather than protruding through the wall.
function truss(g,K,v,terminal){
 const {R,radius,axis,at,style,bed,scale:k}=v
 const {frame,dark,light,gold,paint}=colours(K,style)
 const half=R-.854
 // Form the bead and the gold line in the section itself. Three
 // overlapping sweeps leave slivers where the arch changes tangent.
 const bow=(w,top,bottom,bead)=>{
  const profile=[[-.17,bottom+.066],[.17,bottom+.066],[.39,bottom+.03],[.63,bottom+.03],
   [.68,bottom],[.85,bottom],[1,bottom-.049],[1,top+.043],[.77,top],
   [-.77,top],[-1,top+.043],[-1,bottom-.049],[-.85,bottom],[-.68,bottom],[-.63,bottom+.03],[-.39,bottom+.03]]
  // Both ends sit inside the cornice. Each arris has its own radius.
  const ring=t=>profile.map(([y,d])=>{
   const r=radius-d*k,a=t*asin(half/r)
   return [r*sin(a),y*w*k/2,axis+r*cos(a)]
  })
  const n=Math.ceil(half*3),a=ring(-1)
  let prev=a,length=0
  for(let i=1;i<=n;i++){
   const next=ring(2*i/n-1)
   const end=length+2*radius*span/n
   let u=0
   for(let j=0;j<a.length;j++){
    const l=(j+1)%a.length,v=u+hypot(...a[j].map((p,m)=>p-a[l][m]))
    const gilded=!j||j===1||j===15
    g.face([prev[l],next[l],next[j],prev[j]],gilded?metal:paint,
     gilded?gold:j<5||j>11?bead:frame,[[v,length],[v,end],[u,end],[u,length]].map(([x,y])=>[x/.75,y/2]))
    u=v
   }
   prev=next;length=end
  }
  // Close the exposed arrises either side of the cornice and corbels.
  for(const cap of [a,prev]){
   const center=[cap[0][0],0,(cap[0][2]+cap[8][2])/2]
   for(let j=0;j<cap.length;j++){
    const triangle=[center,cap[j],cap[(j+1)%cap.length]]
    g.face(cap===a?triangle.reverse():triangle,paint,frame)
   }
  }
 }
 const span=at(half)
 bow(.421,-.05,.409,dark)
 if(terminal)return
 bow(.312,1.097,1.381,light)
 const cells=Math.max(6,Math.round(span*radius/1.61))
 for(let j=1-cells;j<cells;j++){
  const a=j*span/cells
  const p=d=>[(radius-d*k)*sin(a),0,axis+(radius-d*k)*cos(a)]
  g.bar(p(.324),p(1.185),.167*k,.14*k,frame,paint)
  for(const s of sides){
   const [x,,z]=p(.785)
   g.box(x,s*.073*k,z-.065*k,.086*k,.032*k,.13*k,gold,metal)
  }
 }
 for(let j=-cells;j<cells;j++){
  const a=(j+.5)*span/cells,r=radius-.783*k,x=r*sin(a),z=axis+r*cos(a)
  if(j===0||j===-1||Math.abs(j+.5)>cells-2){
   g.hoop([x,0,z],.32*k,.069*k,[1,0,0],[0,0,1],gold,metal,20)
  }else{
   const map=(b,d)=>[(radius-d*k)*sin(b),0,axis+(radius-d*k)*cos(b)]
   const flip=(j<0?-j-1:j)%2
   g.bar(map(j*span/cells,flip?.336:1.18),map((j+1)*span/cells,flip?1.18:.336),.083*k,.093*k,light,paint)
  }
 }
 for(const s of sides){
  const x=s*(R-.837)
  const block=(z,w,d,h,col,mat)=>g.box(x,0,bed+z,w,d,h,col,mat)
  block(-1.464,.818,.592,1.51,dark,paint)
  block(-1.516,.945,.712,.179,frame,paint)
  block(-1.58,.82,.623,.094,gold,metal)
  g.drum(x,0,bed-1.926,.164,.415,.384,K.trim,'Stone',8)
  g.band(x,0,bed-1.952,.177,.083,gold,metal,8)
 }
}
// Suspended over the furniture, leaving the centre line of the rose
// and the taller instrument on the dais clear from both directions.
function pendants(g,K,v){
 const {radius,axis,scale:k,lampZ}=v
 for(const s of sides){
  const x=s*4.18,r=.581*k,z=lampZ-.861*r
  const anchor=v.anchor||(u=>axis+Math.sqrt((radius-1.255*k)**2-u*u))
  const top=anchor(x)-.137*k
  K.lantern(g,x,0,z,r)
  g.drum(x,0,z-.37*r,.122*r,.68*r,.388*r,K.gold,metal,8)
  g.drum(x,0,z-.67*r,.033*r,.172*r,.312*r,K.C.edge,metal,8)
  const first=z+2.301*r
  g.band(x,0,first,.039*k,top-first+.07,K.C.edge,metal,8)
  g.drum(x,0,top-.276*k,.09*k,.227*k,.326*k,K.gold,metal,8)
  for(const u of sides)g.bar([x,0,first+.119],[x+u*.88*k,0,anchor(x+u*.88*k)],.038*k,.044*k,K.gold,metal)
 }
}
function hanging(g,K,v){
 const top=v.bed-2.158
 const h=Math.min(top-3.18,5.41)
 g.banner(0,-1.524,top,1.302,h)
 // Tapered stone blocks bed the ends of the hanging rail in the pier.
 for(const s of sides){
  const x=s*.586
  g.box(x,-.875,top-.272,.249,.294,.421,K.trim)
  g.box(x,-.921,top+.116,.308,.349,.108,K.gold,metal)
  g.bar([x,-.901,top-.22],[x,-1.369,top],.078,.091,K.C.edge,metal)
 }
}
module.exports={styles,order,lining,truss,pendants,hanging}
