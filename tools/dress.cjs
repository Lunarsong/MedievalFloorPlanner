// Faceted leaves, hammered pins, cut timber and warm panes, in bay space.
const {beam,pin,post,steps,section,sweep,arc}=require('./timber.cjs')
const {paneFace}=require('./glass.cjs')
function pane(g,l,r,b,t,mode){
 for(const [lo,hi,material,col] of [[0,.16,'Amber','d86316'],[.16,.74,'Honey','ffd066'],[.74,1,'Amber','ff841e']]){
  const h=k=>b+k*(t-b)
  const a=[[...l,h(lo)],[...r,h(lo)],[...r,h(hi)],[...l,h(hi)]]
  paneFace(g,a,mode,material==='Amber')
 }
}
function leaf(g,x,y,z,angle,r,i,flower){
 const a=Math.cos(angle)*r,b=Math.sin(angle)*r
 const pts=[[0,0],[.78,.1],[.57,.58],[.91,.79],[0,1.55],[-.67,.78],[-.55,.52],[-.71,.09]]
 const edge=pts.map(([s,t])=>[x+a*s+b*t,y+.021*t,z+b*s-a*t])
 const center=[x+.6*b,y-.027,z-.6*a]
 const t=flower||['408055','639332','337352','6e9c41','89ad42'][i%5]
 for(let j=0;j<edge.length;j++)g.face([edge[j],center,edge[(j+1)%edge.length]],'Pigment',
  !flower&&j<4?['7fbb56','aac34b','65ad59'][i%3]:t)
}
function ivy(g,x,y,z,length,sign){
 const count=Math.ceil(length/.115)
 let p=[x,y,z]
 g.bar([x,-.068,z],p,.029,.026,'65572a','Pigment')
 for(let i=1;i<=count;i++){
  const t=i/count,a=Math.sin(t*8+.6),s=i%2?sign:-sign
  const q=[x+sign*(.122*a-.058),y-.047*Math.sin(3*t),z-length*t]
  g.bar(p,q,.026,.023,'494430','Pigment')
  leaf(g,...q,s*(.62+.41*a),.133-.065*t,i)
  if(i%3===1)leaf(g,...p,-s*1.15,.12-.064*t,i+2)
  p=q
 }
}
function flowers(g,y){
 const box=(w,d,h)=>[[1-w,y-d,h],[1+w,y-d,h],[1+w,y+d,h],[1-w,y+d,h]]
 g.loft(box(.52,.105,.66),box(.61,.157,.893),'Oak','c57654')
 g.loft(box(.63,.169,.85),box(.635,.172,.919),'Oak','ffc576')
 for(const s of [-1,1])g.bar([1+s*.406,-.077,.514],[1+s*.406,y-.05,.686],.087,.078,'683935','Metal')
 for(let j=0;j<12;j++){
  const x=.476+.096*j,z=.982+.086*Math.sin(j*81),v=y+.056*Math.cos(j*2)
  g.bar([x,y,.907],[x,v,z+.043],.017,.017,'526332','Pigment')
  leaf(g,x,y-.114,.962,2.56*Math.cos(j*5),.088,j)
  for(let i=0;i<5;i++)leaf(g,x,v-.017,z+.042,1.256*i,.034,i,['ffbd32','ee4959','ff8f59','ffe6a9'][j%4])
 }
}
function dress(g,kind,r,mesh){
 const glow=r.glazing!=='open'
 if(kind==='Sash'&&glow){
  // Sash geometry is relative to its own hinge, in the roof's axes.
  const ext=k=>mesh.verts.reduce((n,p)=>Math.abs(p[k])>Math.abs(n)?p[k]:n,0)
  // The short axis is the depth of the moulding. Keep the glazing
  // centred in that depth all the way to the meeting stile.
  const u=ext(0),v=ext(1),horizontal=Math.abs(u)>Math.abs(v)
  const x=horizontal?Math.sign(u)*.62:0,y=horizontal?0:Math.sign(v)*.62
  const h=Math.max(...mesh.verts.map(p=>p[2]))-.021
  pane(g,[0,0],[x,y],0,h,r.glazing)
  for(const t of [.25,.75])g.bar([x*t,y*t,0],[x*t,y*t,h],.023,.027,'774933')
 }
 if(kind==='Window'&&r.windowShape==='square'){
  if(glow)pane(g,[.46,.028],[1.54,.028],.99,2.25,r.glazing)
  if(r.storybook||r.beamBend){
   const lift=(r.storybook?.144:0)+r.beamBend*.01
   beam(g,.277,1.723,-.159,2.254,2.409,.186,-lift,.78,'f1c780','free')
   for(const s of [-1,1])pin(g,1+s*.63,-.252,2.323+lift*.23,.042)
   if(r.storybook){
    beam(g,.245,1.755,-.255,.815,.951,.159,.059,.64,'faba76','free')
    for(const s of [-1,1])pin(g,1+s*.656,-.334,.873,.037)
   }
  }
 }
 if(kind==='Oriel'&&glow){
  const pts=[[.233,-.043],[.46,-.716],[1,-.716],[1.54,-.716],[1.767,-.043]]
  for(let j=1;j<pts.length;j++){
   const [x,y]=pts[j-1],[u,v]=pts[j]
   const a=(y-v)*.035,b=(u-x)*.035
   pane(g,[x+a,y+b],[u+a,v+b],.985,2.18,r.glazing)
  }
 }
 if(['Window','Oriel'].includes(kind)){
  const bay=kind==='Oriel'
  if(r.dressing==='ivy'){
   const y=bay?-.872:-.286
   ivy(g,bay?.48:.34,y,bay?2.35:2.38,bay?.76:.94,1)
   ivy(g,bay?1.47:1.67,y,bay?2.35:2.47,.42,-1)
   if(!bay)ivy(g,.57,-.263,2.457,.293,-1)
  }
  if(r.dressing==='flowers')flowers(g,bay?-.87:-.362)
 }
 if(kind==='RoundFrame'&&r.porch==='gable')porch(g,r)
 if(kind==='RoundFrame'&&r.dressing==='ivy'){
  ivy(g,.7,-.231,2.685,1.06,1);ivy(g,3.21,-.218,2.691,.539,-1)
 }
}

// A two-bay round entrance can carry its own small, swept, tiled hood.
// Keep the central 2.1 m clear, including the stone shoes.
function porch(g,r){
 const center=2,front=-1.42
 for(const s of [-1,1]){
  const x=center+1.32*s
  const base=(z,w)=>section(w,w,.048).map(([a,b])=>[x+a,front+b,z])
  sweep(g,[base(-.31,.296),base(.132,.268),base(.21,.212)],'edd7bd','Stone')
  sweep(g,[base(.201,.232),base(.292,.232),base(.336,.204)],'614858','Metal')
  post(g,{...r,postBend:-s*5,timberVariation:100},s,x,front,.29,2.45,.303)
  g.bar([x,-.08,2.393],[x,front-.214,2.393],.236,.196,'d0904f')
  g.bar([x,-.06,1.741],[x,-.789,2.416],.154,.14,'cb9559')
  const path=steps(9,t=>{
   const dx=x-s*.57*t+s*.066*arc(t),z=1.74+.702*t+.112*arc(t)
   return section(.078,.09).map(([u,d])=>[dx+u*(1-t),front+d,z+s*u*t])
  })
  sweep(g,path,'e4a564','Oak',true)
 }
 beam(g,.415,3.585,front-.085,2.255,2.517,.297,-.155,.92,'eead72','free')
 for(const s of [-1,1]){
  const P=(t,y)=>[center+s*1.837*t,y,3.486-.885*t-.132*arc(t)-.083*(y+1.82)]
  // Curved bargeboards, with the tile face and soffit on the same stations.
  for(let i=0;i<8;i++){
   const t=i/8,u=(i+1)/8
   const a=P(t,-1.84),b=P(u,-1.84),c=P(u,-.055),d=P(t,-.055)
   const tile=[a,b,c,d],uv=[[-.72,-t],[ -.72,-u],[0,-u],[0,-t]]
   if(s<0){tile.reverse();uv.reverse()}
   g.face(tile,'Slates','91a5c6',uv)
   g.face(tile.slice().reverse().map(([x,y,z])=>[x,y,z-.113]),'Oak','b68058')
   const edge=p=>[[0,-.203],[.196,-.236],[.217,-.018],[0,.024]].map(([y,z])=>[p[0],p[1]+y,p[2]+z])
   const ring=p=>s<0?edge(p).reverse():edge(p)
   g.loft(ring(a),ring(b),'Oak',i%2?'ce8f60':'de9959',false)
   if(i===7)g.face(ring(b),'Oak','fdb873')
   const cut=p=>[[0,-.213],[.144,-.213],[.144,0],[0,0]].map(([x,z])=>[p[0]-x*s,p[1],p[2]+z])
   if(i===7)g.loft(cut(b),cut(c),'Oak','cb8856')
   // The back edge is let into the wall.
   const foot=pt=>[pt[0],pt[1]+.106,2.392]
   const inset=[foot(a),foot(b),[b[0],b[1]+.106,b[2]-.073],[a[0],a[1]+.106,a[2]-.073]]
   if(s<0)inset.reverse()
   g.loft(inset.map(([x,y,z])=>[x,y+.081,z]),inset,'Oak','a86d56')
  }
  pin(g,center+s*1.29,front-.239,2.43,.056)
  if(r.dressing==='ivy')ivy(g,center+s*1.48,-1.852,2.56,s>0?.521:.776,s)
 }
 g.bar([2,-1.934,3.5],[2,-.075,3.335],.194,.177,'d29354')
 g.bar([2,-1.75,2.472],[2,-1.75,3.43],.197,.141,'efb373')
 for(const s of [-1,1])g.bar([2,-1.74,2.525],[2+s*.652,-1.74,2.942],.088,.122,'d79455')
 pin(g,2,-1.932,3.49,.059)
}

module.exports={dress,ivy}
