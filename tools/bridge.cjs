// A span overlays the plan without destroying the cells below it. The local
// s axis runs from one bearing to the other, t runs across the gallery.
const {make,section,sweep,steps,arc}=require('./timber.cjs')
function bounds(b){
 const [x,y]=b.at,w=b.width??1
 return [x,y,x+(b.axis==='X'?b.length:w),y+(b.axis==='Y'?b.length:w)]
}
function bridgeAt(r,x,y){
 return r.bridges?.find(b=>{
  const [l,t,u,v]=bounds(b)
  return x>=l&&x<u&&y>=t&&y<v
 })
}
function normalize(r,height){
 if(!Array.isArray(r.bridges))throw Error('Use a list of bridges.')
 const used=new Set(),keys=['at','length','axis','width','floor','style']
 const list=r.bridges.map((it,i)=>{
  const check=(ok,msg)=>{if(!ok)throw Error('Bridge '+(i+1)+' · '+msg)}
  check(it&&typeof it==='object'&&Object.keys(it).every(k=>keys.includes(k)),'Use at, axis, length, width, floor and style.')
  const b={floor:1,width:1,style:'timber',...it}
  check(Array.isArray(b.at)&&b.at.length===2&&b.at.every(Number.isInteger)&&['X','Y'].includes(b.axis),'Start at [x,y] and span X or Y.')
  check([b.length,b.width,b.floor].every(n=>Number.isInteger(n)&&n>0)&&b.floor<r.floors,'Use positive whole squares and select an available upper floor.')
  check(['timber','stone','plain'].includes(b.style),'Choose timber, stone or plain.')
  const [x,y,u,v]=bounds(b)
  check(x>=0&&y>=0&&u<=r.rows[0].length&&v<=r.rows.length,'Keep the span inside the plan.')
  for(let a=x;a<u;a++)for(let d=y;d<v;d++){
   const key=a+','+d
   check(!used.has(key),'Spans may not overlap.')
   used.add(key)
  }
  return b
 })
 for(const b of list){
  const [x,y,u,v]=bounds(b)
  for(let j=0;j<b.width;j++){
   const ends=b.axis==='X'?[[x-1,y+j],[u,y+j]]:[[x+j,y-1],[x+j,v]]
   if(!ends.every(([i,k])=>!used.has(i+','+k)&&height(r,i,k)===r.floors))
    throw Error('A bridge needs full-height rooms at both ends of every row. Draw just the gap between them.')
  }
 }
 return list
}
function underside(b,H=3){
 const [x,y]=b.at,L=2*b.length,W=2*b.width
 const P=(s,t,h)=>b.axis==='X'?[2*x+s,-2*y-W+t,H*b.floor+h]:[2*x+t,-2*y-s,H*b.floor+h]
 return make(g=>{
  const bar=(p,q,...args)=>g.bar(P(...p),P(...q),...args)
  // Exposed floor joists terminate in the two edge girders. Keep the
  // passage entirely free of columns, even on a one-square crossing.
  for(let s=.25;s<L;s+=.5)bar([s,.06,-.271],[s,W-.06,-.271],.12,.146,'c69264')
  for(let t=0;t<=W;t+=2){
   bar([0,t,-.363],[L,t,-.363],.307,.336,'b07651')
   bar([0,t,-.503],[L,t,-.503],.327,.048,'e8ae69')
   if(b.style==='plain')continue
   if(b.style==='stone'){
    // Cut voussoirs around a segmental arch. Each spandrel extends to
    // the beam and the deeper key locks the central joint.
    const n=2*Math.ceil(1.1*L)+1
    const rise=Math.min(.76,L*.171)
    const intrados=k=>-.79-rise*(1-arc(k))
    for(let i=0;i<n;i++){
     const key=i===(n-1)/2
     const block=(k,out)=>{
      const s=k*L,h=intrados(k),j=out?.26:0
      return [s+(2*k-1)*j*.34*Math.sin(k*Math.PI),h+j]
     }
     const prism=(a,b,c,d,w,mat,col)=>{
      const ring=dy=>[a,b,c,d].map(([u,h])=>P(u,t+dy,h))
      g.loft(ring(w),ring(-w),mat,col)
     }
     const l=i/n,h=(i+1)/n,A=block(l,true),B=block(h,true)
     const bottom=k=>{const [s,z]=block(k,false);return [s,z-(key?.064:0)]}
     prism(bottom(l),bottom(h),B,A,key?.248:.203,'Stone',key?'ffe4a5':i%2?'c6ae9a':'dec9a9')
     prism(A,B,[B[0],-.481],[A[0],-.481],.142,'Rubble','f3dcc0')
    }
    // Return each arch onto a dressed pier aligned with the wall post.
    for(const s of [.092,L-.092]){
     const pier=(h,a,w)=>section(a,w,.036).map(([u,v])=>P(s+u,t+v,h))
     const bottom=-H*b.floor-.31,head=-.79-rise
     sweep(g,[pier(bottom,.22,.267),pier(bottom+.38,.214,.26),pier(bottom+.46,.17,.21)],'c8ad96','Stone')
     sweep(g,[pier(bottom+.459,.158,.202),pier(head-.18,.15,.194)],'d8bfa3','Rubble')
     sweep(g,[pier(head-.19,.174,.222),pier(head-.084,.208,.262),pier(head+.064,.208,.262)],'ecd1af','Stone')
    }
   }else{
    for(const d of [-1,1]){
     const X=s=>d===1?s:L-s
     const len=Math.min(1.56,.36*L)
     bar([X(.102),t,-1.22],[X(.102),t,-.382],.257,.276,'ac724e')
     const rib=steps(9,k=>section(.102,.109).map(([dt,h])=>P(X(.106+len*k),t+dt,-1.115+.68*k+.116*arc(k)+h)))
     sweep(g,d===1?rib:rib.reverse(),'dc9859','Oak',true)
     for(const s of [.105,len])bar([X(s),t,-.552],[X(s),t,-.174],.118,.361,'634751','Metal')
    }
   }
  }
  if(b.style==='plain')return
  // Hang the lantern between beams, never through the keystone.
  const lampT=W/2+(b.width%2?0:1)
  const ring=(r,h)=>steps(6,a=>P(L/2+Math.cos(a*2*Math.PI)*r,lampT+Math.sin(a*2*Math.PI)*r,h)).slice(1)
  bar([L/2,lampT,-.195],[L/2,lampT,-.616],.047,.047,'554455','Metal')
  g.loft(ring(.174,-.688),ring(.059,-.585),'Metal','644550')
  g.loft(ring(.098,-.902),ring(.143,-.686),'Honey','ffbe44')
  g.loft(ring(.049,-.97),ring(.13,-.892),'Metal','976348')
  ring(.098,-.902).forEach((p,i)=>g.bar(p,ring(.143,-.686)[i],.018,.018,'634443','Metal'))
 })
}
module.exports={bridgeAt,bounds,normalize,underside}
