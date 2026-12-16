// One well in each multi-storey building. Local +Y follows the first
// flight. A half turn keeps the stair clear of diagonal tower entrances.
const rise=5,steps=14
function well(n,center){
 const wide=n.type==='keep',big=n.type==='orrery'
 const x0=wide?2.64:big?2.18:n.type==='gate'?1.98:1.62
 const w=wide?2.03:big?1.73:1.29,y=wide?2.38:2.1
 const sign=n.type==='gate'||n.type==='keep'||n.at[0]>center[0]?1:-1
 return {id:n.id,at:n.at,levels:n.levels,sign,x0,x1:x0+w,x2:x0+2*w,w,y0:-y,y1:y,y2:y+w+.09}
}
function world(s,u,v){
 if(!s.turret)return [s.at[0]+s.sign*u,s.at[1]+s.sign*v]
 const {dx,dy}=s.turret
 return [s.at[0]+dy*u+dx*v,s.at[1]-dx*u+dy*v]
}
function local(s,x,y){
 const a=x-s.at[0],b=y-s.at[1]
 if(!s.turret)return [a*s.sign,b*s.sign]
 const {dx,dy}=s.turret
 return [dy*a-dx*b,dx*a+dy*b]
}
function polygon(t,R){
 if(['gate','keep'].includes(t))return [[-R,-R],[R,-R],[R,R],[-R,R]]
 const n=t==='drum'?12:8,d=R/Math.cos(Math.PI/n)
 return Array.from({length:n},(_,i)=>{
  const a=(2*i+1)*Math.PI/n
  return [d*Math.cos(a),d*Math.sin(a)]
 })
}
function clip(p,k,h,dir){
 const out=[]
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length],u=(a[k]-h)*dir,v=(b[k]-h)*dir
  if(u>=-1e-7)out.push(a)
  if(u*v<0&&Math.abs(u)>1e-7&&Math.abs(v)>1e-7)out.push(a.map((x,j)=>x+(b[j]-x)*u/(u-v)))
 }
 return out
}
function slab(g,s,type,R,f,C,trim,gold,profile,annex=false){
 const {x0,x1,x2,y0,y1,y2}=s
 const poly=profile||polygon(type,R),left=clip(poly,0,x0,-1),right=clip(poly,0,x2,1)
 const middle=clip(clip(poly,0,x0,1),0,x2,-1)
 const cut=f&&(!s.turret||annex)
 const bands=cut?[left,right,clip(middle,1,y0,-1),clip(middle,1,y2,1)]:[poly]
 const edge=(a,b,col,mat)=>g.face([[...a,-.31],[...b,-.31],[...b,0],[...a,0]],mat,col)
 for(const q of bands){
  g.face(q.map(p=>[...p,0]),'Flags',f?'ffe6ca':'fff4de')
  const ceil=q.map(p=>[...p,-.31]).reverse()
  g.face(ceil,'Limewash','ecd8ba',ceil.map(([x,y])=>[x/3,y/3]))
 }
 for(let i=0;i<poly.length;i++)edge(poly[i],poly[(i+1)%poly.length],trim,'Stone')
 if(f&&type==='keep'){
  // A boxed grid under the stone floor. Trim every joist back to
  // the stair header, keeping the full width of the upper opening.
  const timber=(x,y,w,d,h=.235)=>g.box(x,y,-.302-h,w,d,h,'a56e4f','Chestnut')
  for(const x of [-R+.36,-5.41,-1.42,x0-.133,x2+.133,R-.36]){
   timber(x,0,.266,2*R-.74)
   g.box(x,0,-.563,.142,2*R-.72,.036,'e4ae68','Chestnut')
  }
  for(const v of [-R+.42,-6.16,y0-.123,.04,y2+.123,7.21,R-.42]){
   const joist=(a,b)=>timber((a+b)/2,v,b-a,.242,.173)
   if(v>y0&&v<y2){joist(-R+.34,x0-.05);joist(x2+.05,R-.34)}
   else joist(-R+.34,R-.34)
  }
 }
 if(cut){
  const well=[[x0,y0],[x0,y2],[x2,y2],[x2,y0]]
  for(let i=0;i<4;i++)edge(well[i],well[(i+1)%4],'ce9063','Chestnut')
  rails(g,s,f===s.levels-1,gold)
 }
 if(annex)return
 // Compass mosaic set flush into the centre of the landing.
 for(const [r,w,col] of [[1.30,.027,gold],[1.205,.058,C.edge],[.42,.023,gold]])
  g.hoop([0,0,.007],r,w,[1,0,0],[0,1,0],col,'Metal',24)
 for(let j=0;j<8;j++){
  const p=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r,.015],a=j*Math.PI/4
  const tip=p(a,j%2?.79:1.12)
  g.face([[0,0,.015],p(a-.39,.32),tip],'Metal',gold)
  g.face([[0,0,.015],tip,p(a+.39,.32)],'Pigment',C.cloth)
 }
}
const wood='Chestnut',bronze='Metal',oak='ba7644',dark='704137'
function newel(g,x,y,z,gold,extra=0){
 g.box(x,y,z-.14,.146+extra,.146,1.195,oak,wood)
 g.box(x,y,z-.044,.201+extra,.201,.179,dark,wood)
 g.box(x,y,z+.854,.193+extra,.193,.061,gold,bronze)
 g.box(x,y,z+1.037,.214+extra,.214,.073,dark,wood)
 g.drum(x,y,z+1.11,.116,.06,.103,gold,bronze,4,Math.PI/4)
}
function guard(g,a,b,gold,sloped){
 const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/(sloped?.32:.29))
 const p=(t,h)=>a.map((x,j)=>x+(b[j]-x)*t+(j===2?h:0))
 // Bury the end cuts in the newels without crossing their centre.
 const socket=.039/Math.hypot(a[0]-b[0],a[1]-b[1])
 for(const [h,w,d,col,mat] of [[.087,.106,.121,dark,wood],[.947,.114,.096,oak,wood],[.886,.088,.035,gold,bronze]])
  g.bar(p(socket,h),p(1-socket,h),w,d,col,mat)
 for(let j=1;j<n;j++){
  const t=j/n
  g.bar(p(t,.097),p(t,.94),.054,.054,dark,wood)
  if(j%2)g.bar(p(t,.612),p(t,.706),.078,.078,gold,bronze)
 }
}
function rails(g,s,atTop,gold){
 const {x0,x1,x2,y0,y2}=s
  // Return rails protect the opening above the turn, including the
 // unused up lane on the highest occupied storey.
 for(const x of [x0,x2]){
  // The rising rail separates from the level return at the first
  // newel. Guard the full length of the void behind that flight.
  const inset=x===x0&&!atTop?.13:0
  guard(g,[x-inset,y0,0],[x-inset,y2,0],gold,false)
 }
 guard(g,[x0-(atTop?0:.13),y2,0],[x2,y2,0],gold,false)
 for(const x of [x0,x2])newel(g,x===x0&&!atTop?x-.13:x,y2,0,gold)
 if(atTop){
  guard(g,[x0,y0,0],[x1,y0,0],gold,false)
  for(const x of [x0,x1,x2])newel(g,x,y0,0,gold)
 }
}
function stair(g,s,C,trim,gold,first,H=5){
 const half=H/2,steps=Math.ceil(half/.18),step=half/steps
 const {x0,x1,x2,w,y0,y1,y2}=s,d=(y1-y0)/steps,center=(y1+y2)/2
 // Underside follows the pitch. The two flights meet a stone half-landing.
 g.box(x1,center,half-.255,w*2,y2-y1,.255,trim)
 g.box(x1,y2-.115,0,w*2,.23,half-.255,'ebd4ae','Stone')
 for(const x of [x0,x1,x2]){
  g.bar([x,y2-.14,1.03],[x,y1+.087,half-.19],.165,.19,oak,wood)
  g.box(x,y1+.062,half-.305,.174,y2-y1,.158,dark,wood)
 }
 for(const phase of [0,1]){
  const x=phase?x1:x0,dir=phase?-1:1,b=phase?half:0,Y=i=>(phase?y1:y0)+dir*d*i
  const X=x+w/2
  for(let j=0;j<steps;j++){
   const h=b+step*(j+1),y=Y(j)
   const color=j%3===1?'e4ccaf':trim
   g.box(X,y+dir*d/2,h-step-.047,w-.012,d,step+.047,color)
   // Bullnose and runner stop on the upper landing.
   g.box(X,y+dir*.019,h-.047,w+.01,.072,.051,'efdbb2')
   if(w>1.4){
    g.box(X,y+dir*d/2,h+.004,w*.53,d,.01,C.cloth,'Pigment')
    g.box(X,y-dir*.019,h-step,.53*w,.009,step+.012,C.cloth,'Pigment')
   }
  }
  g.bar([X,Y(0),b-.098],[X,Y(steps),b+half-.098],w-.03,.251,'8c5a3d',wood)
  for(const u of [x+.011,x+w-.011]){
   const a=[u,Y(0),b],c=[u,Y(steps),b+half]
   g.bar([u,Y(0),b-.052],[u,Y(steps),b+half-.052],.126,.325,oak,wood)
   guard(g,a,c,gold,true)
  }
 }
 // Outer rail along landing, terminating at the common inner post.
 for(const x of [x0,x2]){
  guard(g,[x,y1,half],[x,y2,half],gold,false)
  newel(g,x,y2,half,gold)
 }
 guard(g,[x0,y2,half],[x2,y2,half],gold,false)
 for(const x of [x0,x1,x2]){
  newel(g,x,y1,half,gold)
  // Both the offset level rail and the climbing rail enter this post.
  const extra=x===x0&&!first?.13:0
  newel(g,x-extra/2,y0,0,gold,extra)
 }
 // The unoccupied space below the first return is screened.
 if(first){
  g.box(x1+w/2,y0+.08,0,w,.164,2.19,'985a3e',wood)
  g.box(x1+w/2,y0+.08,2.11,w+.071,.239,.17,trim)
  for(const x of [x1+.076,x2-.076])g.box(x,y0+.08,.02,.135,.195,2.13,oak,wood)
  g.star(x1+w/2,y0-.008,1.26,.45)
 }
}

// Geometry and walking use the same flight lengths and turning space.
const compact={x0:.15,x1:1,x2:1.85,w:.85,y0:.096,y1:2.95,y2:3.88}
const turns=H=>H>=4.25
function elevation(s,u,v,old,H,levels){
 if(u<s.x0+.29||u>s.x2-.29||v>s.y2-.40)return null
 if(Math.abs(u-s.x1)<.30&&v<s.y1+.30)return null
 const h=Math.min(1,Math.max(0,(v-s.y0)/(s.y1-s.y0)))*H/2
 const height=u<s.x1?h:H-h
 const k=Math.round((old-height)/H)
 return k<0||k>=levels-1?null:k*H+height
}
module.exports={well,world,local,slab,stair,polygon,rise,steps,rails,compact,turns,elevation}
