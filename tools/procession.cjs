// Carved open rails in the local +X direction. A gallery rotates this
// plane onto its returns and the causeway uses it between successive piers.
const {cos,sin,PI}=Math
function rail(g,length,trim,gold,scale=1){
 const half=length/2
 const beam=(b,h,w,col,mat='Stone')=>{
  const ring=z=>[[-half,-w], [half,-w],[half,w],[-half,w]].map(([x,y])=>[x,y*scale,z])
  g.loft(ring(b),ring(b+h),mat,col)
 }
 beam(-.049,.206,.156,trim)
 beam(.157,.047,.143,'f0d199')
 beam(.877,.087,.134,'efdcb8')
 beam(.964,.035,.147,gold,'Metal')
 beam(.999,.101,.174,trim)
 const count=Math.max(2,Math.round(length/(.32*scale)))
 for(let j=0;j<count;j++){
  const x=(j+.5)*length/count-half
  const ring=(z,r)=>Array.from({length:6},(_,i)=>[x+scale*r*cos(PI*i/3),scale*r*sin(PI*i/3),z])
  let lo=ring(.204,.107)
  for(const [z,r] of [[.281,.091],[.409,.109],[.657,.054],[.807,.066],[.877,.11]]){
   const hi=ring(z,r)
   g.loft(lo,hi,'Stone',trim,false)
   lo=hi
  }
 }
}

// Cut a rectangular bed out of four paving rows. Fill it with a
// flush stone surround and 32 radial segments, without stacking decals.
function compass(g,y,half,depth,gold,cloth){
 const hub=[0,y,-.016],radius=depth*.92
 const p=(i,k)=>[radius*k*cos(PI*i/16),y+radius*k*sin(PI*i/16),hub[2]]
 const corner=i=>{
  const x=cos(PI*i/16),v=sin(PI*i/16),d=Math.max(Math.abs(x),Math.abs(v))
  return [half*x/d,y+depth*v/d,hub[2]]
 }
 const ray=i=>p(i,i%2?.316:i%4?.616:i%8?.858:.98)
 for(let i=0;i<32;i++){
  g.face([hub,ray(i),ray(i+1)],'Metal',i%2?'ffdf84':gold)
  g.face([ray(i),p(i,1),p(i+1,1),ray(i+1)],'Pigment',i%4<2?cloth:'136377')
  g.face([p(i,1),p(i,1.064),p(i+1,1.064),p(i+1,1)],'Metal',gold)
  g.face([p(i,1.064),corner(i),corner(i+1),p(i+1,1.064)],'Stone','f6e6c9')
 }
}
// Align the flagstones to the arch centres. The two metal string lines
// and the teal band occupy their own channels from bridge to threshold.
function paving(g,from,to,gold,cloth){
 const rows=cloth?(to-from)*14/11:Math.ceil((to-from)/.81),step=(to-from)/rows
 const tones=['fff9ea','fdebcd','ffefd9','fff5e5','f3e7d4']
 const half=2.1
 for(let j=0;j<rows;j++){
  const y=from+j*step
  const flag=(i,a,b)=>{
   const ring=(d,h)=>[[a+d,y+d,h],[b-d,y+d,h],[b-d,y+step-d,h],[a+d,y+step-d,h]]
   const top=ring(.009,-.016)
   g.loft(ring(0,-.029),top,'Stone','e1be90',false)
   g.face(top,'Stone',tones[(i*13+j*j+17*j)%tones.length])
  }
  const medallion=cloth&&(j<14||j>=rows-14)&&j%14>=5&&j%14<9
  if(medallion){
   if(j%14===5)compass(g,y+step*2,half,step*2,gold,cloth)
  }else{
   const offset=j%2*.5,cut=i=>half*Math.max(-1,Math.min(1,(i-offset)*.5-1))
   for(let i=0;i<4+j%2;i++)flag(i,cut(i),cut(i+1))
  }
  const mid=j%2?3.3:3.0
  flag(4,2.3,mid);flag(5,mid,4)
  flag(6,-4,-mid);flag(7,-mid,-2.3)
 }
 for(const s of [-1,1])for(const [a,b,tint] of [[half,2.194,gold],[2.194,2.26,'255762'],[2.26,2.3,gold]]){
  const l=s>0?a:-b,r=s>0?b:-a
  g.face([[l,from,-.016],[r,from,-.016],[r,to,-.016],[l,to,-.016]],tint===gold?'Metal':'Pigment',tint)
 }
}
function parapet(g,K,spans,lantern){
 const {C,trim,gold}=K,L=spans*11
 paving(g,-L,0,gold,C.cloth)
 for(const s of [-1,1]){
  const x=3.62*s
  g.box(x,-L/2,-1.317,.762,L,1.294,trim)
  g.box(x,-L/2,-.941,1.03,L,.126,'ffe5bb')
  g.box(x,-L/2,-.342,.903,L,.165,'ede2cf')
  for(let j=0;j<spans;j++){
   const y=-11*(j+.5)
   const turn=pts=>pts.map(([u,v,z])=>[x-v,y+u,z])
   rail({loft:(a,b,...etc)=>g.loft(turn(a),turn(b),...etc)},9.68,trim,gold,1.32)
  }
  for(let j=0;j<=spans;j++){
   const y=-11*j,tall=j%2===0
   // The column below the walk meets a square weathered plinth.
   g.band(x,y,-24,1.213,23.4,C.stone,C.rock,8)
   for(const h of [-9,-5.3,-2.1])g.drum(x,y,h,1.29,1.45,.42,trim,'Stone',8)
   g.drum(x,y,-.772,1.26,1.451,.51,trim,'Stone',8)
   g.box(x,y,-.291,1.94,1.94,.624,'f5deb2')
   g.box(x,y,.333,1.68,1.68,.126,trim)
   const top=tall?3.984:1.323
   g.box(x,y,.459,1.45,1.45,top-.459,C.stone,C.rock)
   g.box(x,y,top,1.556,1.556,.118,trim)
   g.box(x,y,top+.118,1.69,1.69,.073,gold,'Metal')
   g.box(x,y,top+.191,1.82,1.82,.187,trim)
   g.drum(x,y,top+.378,.718,.413,.362,trim,'Stone',8)
   lantern(g,x,y,top+.74,tall?.734:.469)
   if(tall)g.banner(x,y-.838,top-.097,1.042,2.92)
  }
 }
}
module.exports={rail,parapet,paving}
