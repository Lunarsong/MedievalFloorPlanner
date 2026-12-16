// Branches grow from the centre of the stone pot. Every crown is made
// from closed, scalloped tufts with normals shared around each lobe.
const {PI,cos,sin}=Math
const {sweep}=require('./timber.cjs')
const pigments=[
 ['662d4e','ae4768','dc7482','f5a6a1','ffdfbc'],
 ['16443f','28634a','488041','88ab43','c4cf61'],
 ['8c482c','bb622f','e79836','ffbc38','ffe992']
]
function tuft(g,center,w,h,seed,palette,distant=false){
 const [x,y,z]=center,N=distant?6:10,steps=distant?3:5
 const p=(i,j)=>{
  const a=i*2*PI/N+seed+j*.25,b=(j-2.5)*.571
  const r=cos(b)*(1+.14*sin(a*4+seed)+.113*sin(a*7+j))
  return {point:[x+w*r*cos(a),y+w*r*sin(a),z+h*(sin(b)+.067*cos(3*a+j))],
   normal:[cos(b)*cos(a),cos(b)*sin(a),sin(b)*w/h]}
 }
 const rings=Array.from({length:steps+1},(_,j)=>Array.from({length:N},(_,i)=>p(i,j*5/steps)))
 for(let i=0;i<N;i++)for(let j=0;j<steps;j++){
  const a=rings[j],b=rings[j+1],k=(i+1)%N,q=[a[i],a[k],b[k],b[i]]
  const tint=palette[Math.min(4,Math.round(4*j/(steps-1))+(sin(i*4+seed+j*7)>.68?1:0))]
  g.face(q.map(v=>v.point),'Pigment',tint,undefined,q.map(v=>v.normal))
  // Break up the edge with short, folded sprays. Their tips catch the
  // light on the camera-facing and far sides of the tree alike.
  if(!distant&&j>0&&j<4&&cos(i*3+j*1.7+seed)>.03){
   const [u,v,t]=q[0].point
   const a=i*PI*2/N+seed+j*.25
   const pt=(d,s,l)=>[u+w*(d*cos(a)-s*sin(a)),v+w*(d*sin(a)+s*cos(a)),t+h*l]
   const tip=pt(.19,.13,.09+.18*cos(a*7)),foot=pt(-.081,0,-.036)
   g.face([foot,pt(.13,-.04,.061),tip],'Pigment',palette[j+1])
   g.face([foot,tip,pt(.125,.21,-.017)],'Pigment',palette[j])
  }
 }
 g.face(rings[0].map(v=>v.point).reverse(),'Pigment',palette[0])
 g.face(rings[steps].map(v=>v.point),'Pigment',palette[4])
}
function tree(g,k,scale=1,distant=false){
 const P=pigments[k],xyz=(x,y,z)=>[x*scale,y*scale,.415+scale*z]
 const branch=path=>sweep(g,path.map(([x,y,z,r])=>Array.from({length:8},(_,i)=>
  xyz(x+r*cos(PI*i/4),y+r*sin(PI*i/4),z))),'996146','Chestnut',false,true,true,true)
 branch([[0,0,0,.42],[-.057,.032,.65,.272],[.17,.023,1.8,.218],[-.15,.08,3.04,.164],[.1,.35,4.36,.099],[-.38,.1,5.8,.043]])
 for(let i=0;i<10;i++){
  const a=2.4*i+k*1.375,d=i<6?1.69:1.017,t=3.82+.27*i+.25*sin(a*3),u=d*cos(a),v=d*sin(a)
  branch([[i<5?.127:-.131,.049,i<5?1.92:3.12,.134],[u*.67,v*.57,t-.99,.081],[u,v,t,.041]])
  tuft(g,xyz(u,v,t),scale*(1.19+.091*sin(i)),scale*(.96+.17*cos(a)),a,P,distant)
  tuft(g,xyz(u*1.38,v*1.38,t-.31),scale*.739,scale*.633,a+2,P,distant)
 }
 tuft(g,xyz(-.37,.117,6.39),scale*1.33,scale*1.29,k,P,distant)
}
function bed(g,K,k,low,distant=false){
 const {trim,gold}=K
 g.drum(0,0,-.128,2.47,2.31,.462,trim,'Stone',12)
 g.band(0,0,.331,2.4,.056,gold,'Metal',12)
 g.drum(0,0,.387,2.421,2.387,.114,trim,'Stone',12)
 g.band(0,0,.485,2.21,.05,'86a25a','Earth',12)
 for(let i=0;i<12;i++){
  const a=i*PI/6,x=1.693*cos(a),y=1.693*sin(a)
  tuft(g,[x,y,.738],.59,.383,a,pigments[1],distant)
  tuft(g,[x,y,1.087],.24,.182,a,k===0?pigments[2]:pigments[0],distant)
 }
 if(low)tuft(g,[0,0,.759],1.296,.64,k,pigments[1],distant)
 else tree(g,k,1,distant)
}
module.exports={tree,bed}
