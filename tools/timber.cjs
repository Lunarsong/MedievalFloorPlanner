// Local Z is up. Sample a section at a time, keeping the two bearing
// surfaces fixed. The long texture coordinate follows the whole member.
const {geometry}=require('./mesh.cjs')
const arc=t=>4*t*(1-t)
const steps=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
const section=(a,b,c=Math.min(a,b)*.24)=>[
 [-a+c,-b],[a-c,-b],[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c]]
function sweep(g,rings,tint,mat='Oak',bright=false,start=true,endCap=true,smooth=false){
 // Average the tangent along each arris only. The two flanks of a
 // moulding share a position but must retain distinct normals.
 function normal(k,i,j,v){
  const a=rings[Math.max(0,k-1)][v],b=rings[Math.min(rings.length-1,k+1)][v]
  const [x,y,z]=b.map((p,n)=>p-a[n])
  const [u,w,h]=rings[k][i].map((p,n)=>p-rings[k][j][n])
  return [y*h-z*w,z*u-x*h,x*w-y*u]
 }
 const dist=(p,q)=>Math.hypot(...p.map((v,i)=>v-q[i]))
 if(start)g.face(rings[0].slice().reverse(),mat,tint)
 if(endCap)g.face(rings.at(-1),mat,tint)
 let length=0
 for(let k=1;k<rings.length;k++){
  const a=rings[k-1],b=rings[k],end=length+dist(b[0],a[0])
  let offset=0
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length,w=offset+dist(rings[0][i],rings[0][j])
   g.face([a[j],b[j],b[i],a[i]],mat,bright&&i%2?'ffe3a1':tint,
    [[w,length],[w,end],[offset,end],[offset,length]].map(([u,v])=>[u/.75,v/2]),
    smooth?[normal(k-1,i,j,j),normal(k,i,j,j),normal(k,i,j,i),normal(k-1,i,j,i)]:undefined)
   offset=w
  }
  length=end
 }
}
function make(fn){
 const m={},g=geometry(m)
 g.use('part');fn(g)
 return m.part
}
function merge(a,b){
 return {verts:a.verts.concat(b.verts),faces:a.faces.concat(b.faces.map(f=>f.map(j=>j+a.verts.length))),
  uvs:a.uvs.concat(b.uvs),materials:a.materials.concat(b.materials),tints:a.tints.concat(b.tints)}
}
function pin(g,x,y,z,r=.032){
 const ring=(d,w)=>steps(8,t=>[x+Math.cos(t*6.283185)*w,y-d,z+Math.sin(t*6.283185)*w]).slice(1)
 g.loft(ring(-.01,r),ring(.016,r*.77),'Metal','674638')
 g.loft(ring(.016,r*.68),ring(.024,r*.54),'Metal','e3a652')
}
// A thick top and foot, a planed arris, a slight change of direction in
// the grain. Opposite hands share sections. No random offsets at joints.
function post(g,r,hand,x=0,y=0,lo=0,hi=2.8,w=r.postWidth/100,main=true,onSill=false){
 const v=r.timberVariation/100,a=w/2,depth=main?a:.096
 const dx=t=>arc(t)*(r.postBend*.01+v*hand*.016*Math.sin(6.28*t))
 const scale=t=>1+v*((main?.52:.23)*(2*t-1)**4-.046*arc(t))
 const ring=(t,pad=0)=>section(a*scale(t)+pad,(main?depth*scale(t):depth-.004*v*arc(t))+pad).map(([u,d])=>[x+dx(t)+u,y+d,lo+t*(hi-lo)])
 if(onSill){
  // Match the flare at the floor, with a shoulder seated on the stone.
  const foot=t=>ring(t).map(([u,d,z])=>[u*Math.min(1,.156/(a*scale(t))),d<0?d*Math.min(1,.117/(depth*scale(t))):d,z])
  const seat=.384/(hi-lo)
  sweep(g,[foot(-.001),foot(seat),ring(seat+.001),...steps(9,t=>ring(.2+.8*t))],'e8a962','Oak',v>.24)
 }else sweep(g,steps(10,t=>ring(t)),'e8a962','Oak',v>.24)
 if(main)for(const t of [onSill?.199:.13,.89]){
  const iron=v>.32,d=iron?.061/(hi-lo):0
  if(iron)sweep(g,[ring(t-d,.01),ring(t-d*.78,.023),ring(t+d*.78,.023),ring(t+d,.01)],'564857','Metal')
  const ext=depth*scale(t)+(iron?.023:0)
  for(const s of iron?[-1,1]:[0])pin(g,x+dx(t)+s*w*.228,y-ext,lo+(hi-lo)*t,iron?.031:.021)
 }
 return dx
}
// Run along X. For a summer the upper plane stays in contact with every
// crossing joist. A joist bows sideways in plan, leaving both seats flat.
function beam(g,x1,x2,y,bottom,top,depth,bend,v,tint='dc9d70',mode='wall'){
 const bow=mode==='summer'?Math.max(bend,-(top-bottom)*.52):bend
 const ring=t=>{
  const b=bow*arc(t),flank=mode==='joist'?b:0
  const z=mode==='joist'?0:b
  const h=top-bottom+(mode==='joist'?0:v)*.03*(2*t-1)**4
  const extent=h+(mode==='free'?0:z)
  return section(depth/2*(mode==='joist'?1+.18*v*(2*t-1)**4:1),extent/2,mode==='wall'?.012:undefined).map(([u,w])=>[x1+t*(x2-x1),y+flank+u,top+(mode==='free'?-z:0)-extent/2+w])
 }
 sweep(g,steps(8,ring),tint,'Oak',v>.24)
}
function frame(g,name,r,hand){
 const v=r.timberVariation/100,camber=r.beamBend/100,short=name==='Knee',h=short?.95:2.8
 const top=h-(short?.14:.2),c=short?camber*.57:camber
 g.bar([.026,0,(h+.012)/2],[1.974,0,(h+.012)/2],.148,h-.026,'ffe4b8','Plaster')
 beam(g,.059,1.941,0,top,h,.232,c,v)
 beam(g,.059,1.941,0,0,.137,.226,0,v,'b87e52')
 // The studs and raking braces seat behind both planed rail arrises.
 // Use the actual piecewise-linear underside, including the end flare.
 const seat=x=>{
  const station=(x-.059)*8/1.882,i=Math.max(0,Math.min(7,Math.floor(station)))
  const bottom=t=>top-c*arc(t)-v*.03*(2*t-1)**4
  return bottom(i/8)*(1-station+i)+bottom((i+1)/8)*(station-i)
 }
 const lo=.132,hi=seat(1)+.012
 const off=post(g,r,hand,1,0,lo,hi,r.studWidth/100,false)
 if(!short)for(const s of [-1,1]){
  const base=name==='Brace'?1.02:1.018,x=1+off((base-lo)/(hi-lo))
  if(name==='Brace'){
   // Grow each brace from a housed tenon. The bottom cut follows the
   // stud over its full height. Transition to a level seat at the rail.
   const w=r.studWidth*.01,taper=Math.min(.17,w*.84)
   const root=base+.15,head=seat(1+s*.79)
   const rings=steps(12,t=>{
    const toe=t*t,heel=(1-t)**3
    const curve=r.braceBend*.0065
    const z=root+(head-root)*t+arc(t)*r.braceBend*.003
    const x0=1+off((root-lo)/(hi-lo))+s*w*.26
    const dx=x0+(1+s*.79-x0)*t-s*curve*arc(t)
    const radius=w*(.54+.15*v*(2*t-1)**2)
    return section(radius,.088).map(([u,d])=>{
     const y=z-s*u*((1-t)*taper/radius+.31*arc(t))
     const drift=off((y-lo)/(hi-lo))-off((root-lo)/(hi-lo))
     const xx=dx+u*(toe+.55*arc(t))+drift*heel
     return [xx,d,t===1?seat(xx)+.007:y]
    })
   })
   sweep(g,rings,'ebac78','Oak',v>.24)
   // The through peg is set into the receiving member on both faces.
   if(s===1){
    const cx=1+off((root-lo)/(hi-lo)),pr=Math.min(.032,w*.21)
    pin(g,cx,-.094,root,pr)
    const cap=y=>steps(8,t=>[cx+Math.cos(t*6.283185)*pr,y,root+Math.sin(t*6.283185)*pr]).slice(1).reverse()
    g.loft(cap(.09),cap(.108),'Oak','edbe82')
   }
   pin(g,1+s*.79,-.116,top+.087)
  }else{
   const end=1+s*.936
   beam(g,Math.min(x,end),Math.max(x,end),0,base-.068,base+.068,.171,camber/2,v,'efb579','free')
  }
 }
 pin(g,1,-.116,h-.07)
 pin(g,1,-.113,.069,Math.min(.026,r.studWidth*.0026))
}
module.exports={arc,steps,section,sweep,make,merge,post,pin,beam,frame}
