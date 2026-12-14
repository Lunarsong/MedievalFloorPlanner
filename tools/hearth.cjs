// World metres, Z up. The back of the fireplace faces the selected cell edge.
// A masonry pier carries one independent vertical passage per occupied hearth.
const {geometry}=require('./mesh.cjs')
const eps=1e-8
function stack(cx,cy,side,levels,fires,loft=false){
 const [dx,dy]=({N:[0,1],E:[1,0],S:[0,-1],W:[-1,0]})[side]
 const x=cx+.52*dx,y=cy+.52*dy
 const P=(a,b,z)=>[x+dy*a+dx*b,y-dx*a+dy*b,z]
 const local=([u,v])=>[(u-x)*dy-(v-y)*dx,(u-x)*dx+(v-y)*dy]
 const width=.36*fires.length+.27,half=width/2
 const holes=fires.slice().sort((a,b)=>a-b).map((floor,i)=>({floor,u:.36*(i-(fires.length-1)/2)}))
 const bounds=[x-(dx?.28:half),y-(dy?.28:half),x+(dx?.28:half),y+(dy?.28:half)]
 return {cx,cy,side,x,y,dx,dy,P,local,levels,loft,width,half,holes,bounds}
}
function split(poly,k,h,sign){
 const a=[],b=[]
 for(let i=0;i<poly.length;i++){
  const p=poly[i],q=poly[(i+1)%poly.length],d=(p[k]-h)*sign,e=(q[k]-h)*sign
  if(d>=-eps)a.push(p)
  if(d<=eps)b.push(p)
  if(d*e<0&&Math.min(Math.abs(d),Math.abs(e))>eps){
   const v=p.map((x,j)=>x+(q[j]-x)*d/(d-e))
   a.push(v);b.push(v)
  }
 }
 return [a,b]
}
function clip(poly,bounds){
 const keep=[]
 for(const [k,h,s] of [[0,bounds[0],1],[0,bounds[2],-1],[1,bounds[1],1],[1,bounds[3],-1]]){
  if(poly.every(p=>s*(p[k]-h)<=eps))return [keep.concat([poly]),[]]
  const [inside,out]=split(poly,k,h,s)
  if(out.length>=3)keep.push(out)
  if(inside.length<3)return [keep,[]]
  poly=inside
 }
 return [keep,poly]
}
function triangles(poly,emit){
 for(let k=1;k<poly.length-1;k++){
  const a=poly[0],b=poly[k],c=poly[k+1],r=b.map((x,i)=>x-a[i]),s=c.map((x,i)=>x-a[i])
  if(Math.hypot(r[0]*s[1]-r[1]*s[0],r[2]*s[0]-r[0]*s[2],r[1]*s[2]-r[2]*s[1])>1e-10)emit([a,b,c])
 }
}
// Clip the final fitted triangles in world space, after jetty deformation.
// The apron reuses the slate profile even across a skew ridge or a valley.
function pierce(st,entries){
 const {bounds,width}=st
 const wide=bounds.map((v,i)=>v+(i<2?-.126:.126))
 let low=Infinity,high=-Infinity,area=0
 const apron=[]
 for(const [name,m] of entries){
  if(/Sash|RoofEdge|Verge|AnnexRoof/.test(name))continue
  if(!m.verts.some(p=>p[0]>=wide[0]&&p[0]<=wide[2]&&p[1]>=wide[1]&&p[1]<=wide[3])&&!/Canopy|Sweep|Dormer|Flashing/.test(name))continue
  const out={},g=geometry(out)
  g.use('clipped')
  for(let j=0;j<m.faces.length;j++){
   const poly=m.faces[j].map((i,k)=>[...m.verts[i],...m.uvs[j][k]])
   const mat=m.materials[j],col=m.tints[j]
   const outside=[0,1].some(k=>poly.every(p=>p[k]<wide[k])||poly.every(p=>p[k]>wide[k+2]))
   const emit=pts=>g.face(pts.map(p=>p.slice(0,3)),mat,col,pts.map(p=>p.slice(3)))
   if(outside){emit(poly);continue}
   const [kept,hole]=clip(poly,bounds)
   if(hole.length&&/Dormer/.test(name))throw Error('Move the chimney or dormer. Their roof openings overlap.')
   if(mat==='Slates'){
    triangles(hole,([a,b,c])=>{
     area+=Math.abs((a[0]-b[0])*(a[1]-c[1])-(a[1]-b[1])*(a[0]-c[0]))*.5
     for(const p of [a,b,c]){low=Math.min(low,p[2]);high=Math.max(high,p[2])}
    })
    const [,patch]=clip(poly,wide)
    if(patch.length)for(const part of clip(patch,bounds)[0])triangles(part,t=>apron.push(t.map(([x,y,z])=>[x,y,z+.032])))
   }
   if(!hole.length)emit(poly)
   else for(const part of kept)triangles(part,emit)
  }
  Object.assign(m,out.clipped)
 }
 if(!Number.isFinite(low)||Math.abs(area-width*.56)>1e-5)throw Error('The chimney needs an uninterrupted patch of roof.')
 return {low,high,apron}
}
function masonry(st,roof,surfaces,put,label,layer,H=3){
 const {P,half:w,holes,levels,loft,bounds}=st
 const {use,face,bar,loft:extrude}=geometry(surfaces)
 const begin=(key,group)=>{const n=label+key;use(n);put(group,n,0,0,0)}
 const ivory='eddbb9',rock='cfbba1',dark='58423b',iron='49403a',red='b65b3b'
 const ring=(l,r,a,b,z)=>[P(l,a,z),P(r,a,z),P(r,b,z),P(l,b,z)]
 function box(l,r,a,b,z,t,col=rock,mat='Stone'){
  if(r-l<eps||b-a<eps||t-z<eps)return
  extrude(ring(l,r,a,b,z),ring(l,r,a,b,t),mat,col)
 }
 // The floor and ceiling are four framed strips around the continuous pier.
 function floor(h){
  function planks(l,r,a,b){
   const pts=ring(l,r,a,b,h),bottom=ring(l,r,a,b,h-.20)
   const lid=(p,sign)=>face(p,sign===1?'Boards':'Oak',sign===1?'fff6e2':'ffca90',p.map(([x,y])=>[-sign*y/2,x/2]))
   lid(pts,1);lid(bottom.slice().reverse(),-1)
   extrude(bottom,pts,'Oak','b48363',false)
  }
  planks(-1,1,-1.52,-.28);planks(-1,1,.28,.48)
  for(const s of [-1,1]){
   planks(s<0?-1:w,s<0?-w:1,-.28,.28)
   bar(P(s*(w+.071),-.39,h-.178),P(s*(w+.071),.39,h-.178),.14,.175,'a26542')
  }
  for(const y of [-.35,.35])bar(P(-1,y,h-.178),P(1,y,h-.178),.135,.17,'b47a53')
 }
 function shaft(h,t,active){
  // Exterior skin and inner liners. No horizontal lids across through flues.
  const panel=(x,y,a,b,z,o,col='ded2bb',mat='Rubble')=>{
   if(o-z<eps||Math.hypot(a-x,b-y)<eps)return
   // Wrap complete repeats around the exterior perimeter. Splitting
   // a course at an opening or a deck must not restart the brick bond.
   const perimeter=4*w+1.12
   const unit=perimeter/Math.max(1,Math.round(perimeter/1.96))
   const start=y===-.28&&b===y?x+w:x===w&&a===x?2*w+y+.28:
    y===.28&&b===y?3*w+.56-x:x===-w&&a===x?4*w+.84-y:0
   const l=start/unit,u=l+Math.hypot(a-x,b-y)/unit
   face([P(x,y,z),P(a,b,z),P(a,b,o),P(x,y,o)],mat,col,[[l,z/1.72],[u,z/1.72],[u,o/1.72],[l,o/1.72]])
  }
  panel(w,-.28,w,.28,h,t);panel(w,.28,-w,.28,h,t);panel(-w,.28,-w,-.28,h,t)
  const run=(l,r,z,o)=>{
   if(active){
    panel(l,-.28,r,-.28,z,Math.min(o,h+1.87),'665250')
    panel(l,-.28,r,-.28,Math.max(z,h+1.87),o)
   }else panel(l,-.28,r,-.28,z,o)
  }
  if(active){
   const l=active.u-.116,r=active.u+.116
   run(-w,l,h,t);run(r,w,h,t);run(l,r,h,h+1.24);run(l,r,h+1.87,t)
   for(const x of [l,r]){
    const pts=[P(x,-.28,h+1.24),P(x,-.121,h+1.24),P(x,-.121,h+1.87),P(x,-.28,h+1.87)]
    face(x===l?pts:pts.reverse(),'Stone',dark)
   }
   box(l,r,-.28,.121,h+1.199,h+1.24,dark)
   box(l,r,-.28,-.121,h+1.87,h+1.9,dark)
  }else run(-w,w,h,t)
  for(const hole of holes){
   const l=hole.u-.116,r=hole.u+.116,z=Math.max(h,H*hole.floor+1.24)
   if(z>=t)continue
   const side=(x,y,a,b,k=z)=>panel(x,y,a,b,k,t,'3e3030','Stone')
   side(r,-.121,l,-.121,active===hole?h+1.87:z)
   side(l,-.121,l,.121);side(l,.121,r,.121);side(r,.121,r,-.121)
  }
 }
 function ledge(z,t,d,col){
  // Punched capstone with solid dividers between adjacent passages.
  box(-w-d,w+d,-.28-d,-.121,z,t,col)
  box(-w-d,w+d,.121,.28+d,z,t,col)
  let l=-w-d
  for(const {u} of holes){box(l,u-.116,-.121,.121,z,t,col);l=u+.116}
  box(l,w+d,-.121,.121,z,t,col)
 }
 const fire=[]
 function hearth(h,f){
  const b=.82,a=.555,foot=h+.108,k=h+1.052
  if(w<a)for(const s of [-1,1])box(s<0?-a:w,s<0?-w:a,-.278,.161,h+.001,k+.453,rock,'Rubble')
  box(-.893,.893,-1.271,-.274,h+.003,foot,rock,'Flags')
  box(-.827,.827,-1.31,-1.244,h+.013,foot-.021,ivory)
  box(-a,a,-.871,-.275,foot,foot+.024,'665249','Flags')
  for(const s of [-1,1]){
   const j=(l,r,y,v,z,t,c,m)=>box(s>0?l:-r,s>0?r:-l,y,v,z,t,c,m)
   j(a,b,-.81,-.23,foot,k,'d4be99','Rubble')
   j(a-.03,b+.04,-.895,-.208,foot,foot+.16,ivory)
   for(let i=0;i<4;i++)j(a,b-.018,-.856,-.805,foot+.16+i*.179,foot+.335+i*.179,i%2?rock:ivory)
   j(a-.046,b+.04,-.90,-.19,k-.084,k+.027,ivory)
   j(.548,.59,-.755,-.255,foot,k,'4c3b35')
   j(.48,.664,-.927,-.78,k+.347,k+.53,'ad9070')
  }
  // Segmental stone arch with a proud keystone and recessed firebox.
  const voussoir=(angle,r,y)=>P(Math.cos(angle)*r,y,k+Math.sin(angle)*r*.58)
  for(let i=0;i<11;i++){
   const l=i*Math.PI/11+.002,r=(i+1)*Math.PI/11-.002,tip=i===5
   const section=y=>[voussoir(l,.54,y),voussoir(l,tip?.889:.816,y),voussoir(r,tip?.889:.816,y),voussoir(r,.54,y)]
   extrude(section(-.572),section(tip?-.948:-.886),'Stone',tip?'fff0ce':i%2?rock:ivory)
  }
  for(const s of [-1,1]){
   const p=(u,v)=>P(s*u,-.761,k+v)
   const infill=[p(.81,.025),p(.81,.456),p(.05,.456),p(.52,.305)]
   face(s===1?infill:infill.reverse(),'Stone',rock)
  }
  // A gathering hood funnels the recess into just this floor's side inlet.
  const mouth=holes.find(q=>q.floor===f)
  const lip=ring(-.811,.811,-.865,-.276,k+.452),neck=ring(-w,w,-.302,-.276,h+2.27)
  // Leave the wall-facing side open to the throat in the masonry.
  for(const i of [0,1,3]){
   const j=(i+1)%4
   face([lip[i],lip[j],neck[j],neck[i]],'Plaster','ebd0a5')
  }
  bar(P(-.911,-.861,k+.516),P(.911,-.861,k+.516),.204,.122,'ad7549')
  bar(P(-.934,-.856,k+.601),P(.934,-.856,k+.601),.28,.071,'dc9f68')
  const nr=mouth.u+.116,nl=mouth.u-.116
  for(const s of [-1,1]){
   const x=s>0?nr:nl
   const wall=[P(s*.536,-.792,k),P(s*.536,-.281,k),P(x,-.281,h+1.87),P(x,-.38,h+1.87)]
   face(s>0?wall.reverse():wall,'Stone','452f2b')
  }
  face([P(-.536,-.792,k+.28),P(nl,-.38,h+1.87),P(nr,-.38,h+1.87),P(.536,-.792,k+.28)].reverse(),'Stone','493632')
  face([P(nl,-.38,h+1.87),P(nl,-.28,h+1.87),P(nr,-.28,h+1.87),P(nr,-.38,h+1.87)],'Stone',dark)
  for(const s of [-1,1]){
   bar(P(.337*s,-.926,foot),P(.337*s,-.926,foot+.37),.039,.044,iron,'Metal')
   bar(P(.337*s,-.973,foot+.124),P(.337*s,-.371,foot+.124),.058,.064,iron,'Metal')
   bar(P(.337*s,-.926,foot+.34),P(.337*s,-.926,foot+.408),.081,.081,'ba864a','Metal')
  }
  // Charred split logs and irregular coals. Small emissive meshes work in
  // offline exports without an engine-specific fire shader or particle system.
  for(const [y,z,t] of [[-.49,.181,.068],[-.767,.195,-.035],[-.686,.318,.108]]){
   const end=(x,v,a)=>Array.from({length:7},(_,j)=>{
    const q=j*2*Math.PI/7+a
    return P(x,v+.093*Math.cos(q),foot+z+.081*Math.sin(q)+x*.037)
   })
   extrude(end(-.445,y,.12),end(.442,y+t,.45),'Oak','432b26')
   bar(P(-.32,y-.088,foot+z),P(.165,y+t-.082,foot+z+.016),.016,.014,'a43106','Ember')
  }
  for(let i=0;i<21;i++){
   const x=.406*Math.sin(i*2.42),y=-.804+.097*Math.cos(i*1.37)
   const r=(k,h)=>Array.from({length:5},(_,j)=>P(x+k*Math.cos(j*1.257+i),y+k*Math.sin(j*1.257+i),foot+h))
   extrude(r(.057,.024),r(.032,.061+.028*Math.sin(i)),'Ember','bf380d')
  }
  for(let i=0;i<12;i++){
   const x=-.35+.065*i,y=-.686-.156*Math.sin(2.74*i),base=foot+(y<-.782?.155:.292)
   const height=(.77-.73*Math.abs(x))*(.69+.28*Math.cos(2.42*i))
   const r=(k,v,d)=>Array.from({length:5},(_,j)=>{
    const a=j*1.256637+i*.39
    return P(x+v*Math.cos(a)+d-.12*k*x,y+v*.82*Math.sin(a)+.028*Math.sin(10*k+i),base+k*height)
   })
   const a=r(0,.044,0),b=r(.29,.058,.024*Math.sin(i)),c=r(.56,.038,-.037*Math.cos(i)),d=r(.79,.019,.045*Math.sin(i)),e=r(1,.002,.084*Math.sin(i+.61))
   for(const [u,v,m] of [[a,b,'Flame'],[b,c,i%3?'Fire':'Flame'],[c,d,'Fire'],[d,e,'Ember']])extrude(u,v,m,'c1430f',false)
  }
  fire.push({floor:f,eye:P(0,-2.91,h+1.6),target:P(0,-.66,h+1.09),light:P(0,-1.015,h+.58)})
 }
 const ceiling=levels+Number(loft)
 for(let f=0;f<ceiling;f++){
  begin('Floor'+f,layer(f));floor(H*f)
  if(f===levels)continue
  begin('Breast'+f,layer(f))
  if(!f)box(-w-.117,w+.117,-.42,.42,-.68,-.005,rock,'Rubble')
  const active=holes.find(q=>q.floor===f)
  shaft(H*f,H*(f+1),active)
  if(active)hearth(H*f,f)
 }
 const top=Math.max(roof.high+.87,levels*H+2.3,loft?levels*H+2.83:0)
 begin('Crown','Roof')
 shaft(H*levels,top)
 for(const pts of roof.apron)face(pts,'Metal','738a90')
 ledge(top-.324,top-.251,.04,'a76243')
 ledge(top-.158,top-.064,.054,'b47955')
 ledge(top-.064,top+.08,.107,'efdabc')
 for(const {u} of holes){
  const oct=(r,z)=>Array.from({length:8},(_,i)=>P(u+r*Math.cos(i*Math.PI/4),r*Math.sin(i*Math.PI/4),top+z))
  const rows=[[.169,.08],[.17,.158],[.144,.184],[.139,.47],[.173,.48],[.173,.559],[.103,.559],[.103,.08]]
  for(let i=1;i<rows.length;i++)extrude(oct(...rows[i-1]),oct(...rows[i]),'Stone',i===7?'51352a':i===6?'f1c295':red,false)
 }
 return {bounds,top,low:roof.low,high:roof.high,fire,passages:holes.map(({floor,u})=>({floor,from:P(u,0,floor*H+1.26),
   route:[P(0,-.66,H*floor+.72),P(0,-.61,H*floor+.99),P(u,-.45,H*floor+1.18),P(u,-.32,H*floor+1.54),P(u,0,H*floor+1.58)],to:P(u,0,top+.559)}))}
}
module.exports={stack,pierce,masonry}
