// Fitted Gothic hall fronts. Metres in the wall plane, street towards -Y.
const {PI,cos,sin}=Math
const {moulding,pointed}=require('./gothic.cjs')
const {sweep,section}=require('./timber.cjs')
const {pinnacle}=require('./fronts.cjs')
const {paneFace}=require('./glass.cjs')
const {repeats}=require('./campus-uv.cjs')
const styles={classic:'Classic rose',radiant:'Radiant rose',collegiate:'Collegiate lights',sunburst:'Crowned sun'}
const stone='Stone',metal='Metal',pale='ffe5bb',shadow='bd966c'
const both=[-1,1]
const sample=(n,f)=>Array.from({length:n+1},(_,i)=>f(i))

// The rose is a hole through the ashlar, not a disc over a second window.
// Split each petal into a leaf, a border and the field between leaves.
// Their shared edges cut a single sheet of coloured glass, on both faces.
function wheel(g,K,z,half,r,mode,sun){
 const {C,gold,trim,real}=K
 const rays=sun?12:8,n=rays*12,angle=2*PI/n
 const pt=(a,d,y)=>[d*cos(a),y,z+d*sin(a)]
 const ring=(i,d,y)=>pt(i*angle,d,y)
 const field=real?'72644b':C.rock==='Limestone'?'243997':C.cloth
 const centre=sun?.255:.19
 const leaf=sun?(real?'d2b47f':'fc862f'):'547aed'
 const sheet=(poly,color)=>{
  if(mode==='open')return
  if(mode==='clear'||!color||color===pale)return paneFace(g,poly,mode,color===pale)
  const mat=mode==='lit'?'Pigment':'JewelGlass'
  g.face(poly,mat,color)
  g.face(poly.slice().reverse(),mat,color)
 }
 for(let i=0;i<n;i++){
  const edge=j=>ring(j,half/Math.max(Math.abs(cos(j*angle)),Math.abs(sin(j*angle))),0)
  const face=[ring(i,r,0),edge(i),edge(i+1),ring(i+1,r,0)]
  // Radial seams inside the wall would produce two faces in the
  // same plane. Only the reveal and the two wall skins are exposed.
  const back=face.map(([x,y,h])=>[x,y+.78,h])
  g.face(face,C.rock,C.stone)
  g.face(back.slice().reverse(),C.rock,C.stone)
  g.face([face[0],face[3],back[3],back[0]],C.rock,C.stone)
  // A recessed soffit with a splayed interior return.
  const cut=j=>[[.978,.589],[.973,.16],[1.035,-.184],[1.088,-.164],[1.089,.831],[1.041,.876]].map(([d,y])=>ring(j,r*d,y))
  g.loft(cut(i),cut(i+1),stone,(i>>2)%2?trim:pale,false)
  const pane=(j,d)=>ring(j,r*d,.36)
  sheet([[0,.36,z],pane(i,centre),pane(i+1,centre)],field)
  sheet([pane(i,.89),pane(i,.99),pane(i+1,.99),pane(i+1,.89)],i%12<2||i%12>=10?pale:field)
 }
 for(const [d,y,w,col,mat] of [[1.059,-.19,.033,gold,metal],[1.009,-.132,.031,C.edge,stone],[.966,.107,.036,gold,metal],
  [.9,.19,.035,trim,stone],[.902,.19-.043*r,.013,gold,metal],[.895,.473,.039,trim,stone],[centre+.004,.495,.046,gold,metal],[centre+.002,.125,.04,gold,metal],[centre-.053,.126,.024,trim,stone]])
  g.hoop([0,y,z],d*r,w*r,[1,0,0],[0,0,1],col,mat,n)
 for(let j=0;j<rays;j++){
  const dx=PI/rays,a=j*dx*2
  const spoke=sun?[.16,.43,.628,.772,.835,.71,.48,.277,.095]:[.11,.32,.54,.72,.813,.832,.76,.52,.11]
  // End at a sampled vertex of the outer ring. Dividing the half
  // sector at 1, 3 and 6 stations leaves no slivers at the spring.
  const pos=(i,k,s,y=.36)=>{
   const width=i===8?[0,1/6,.5,1]:[0,spoke[i]*.47,spoke[i],1]
   return pt(a+s*dx*width[k],r*(centre+i*(.89-centre)/8),y)
  }
  const xz=([u,,v])=>[u,v]
  for(const s of both){
   for(let i=0;i<8;i++)for(let k=0;k<3;k++){
    const q=[pos(i,k,s),pos(i+1,k,s),pos(i+1,k+1,s),pos(i,k+1,s)]
    sheet(s>0?q:q.reverse(),k===2?field:k===1?(i<4?pale:null):i<3?null:i<6?leaf:pale)
   }
   const rim=sample(8,i=>xz(pos(i,2,s)))
   moulding(g,rim,.5+s*.008,r*(sun?.033:.041),.451,trim)
   moulding(g,rim,.061+s*.008,r*.02,.082,gold,false,metal)
   const inner=sample(8,i=>xz(pos(i,1,s)))
   moulding(g,inner,.397,r*.012,.097,C.edge,false,metal)
  }
  const fork=xz(pt(a+dx,.69*r,0))
  for(const s of both){
   const [u,v]=xz(pt(a+dx+s*.077,.787*r,0))
   const path=[xz(pt(a+dx,(centre+.016)*r,0)),fork,[u,v],xz(pt(a+dx+s*.1,.896*r,0))]
   if(s===1)path.shift()
   moulding(g,path,.449+s*.015,.026*r,.278,gold,false,metal)
  }
  const [x,,h]=pt(a+dx,.793*r,0)
  g.hoop([x,.145,h],.07*r,.015*r,[1,0,0],[0,0,1],gold,metal,16)
 }
 if(sun){
  for(let i=0;i<24;i++){
   const ray=k=>pt(k*PI/12,r*(k%2?.108:k%6?.177:.222),.093)
   g.face([[0,-.11,z],ray(i),ray(i+1)],metal,i%2?gold:pale)
  }
 }else g.star(0,.125-.021*r,z,.144*r)
}

// Graded openings in one wall, with real sill heights and a continuous
// course above each shoulder. The central light has the widest tracery.
function lights(g,K,base,H){
 const h=H-base,drop=h*.229,rise=Math.min(2.63,h*.325)
 const sill=.457
 g.lancet(0,0,base,4,h,1.528,sill,rise,true,false,.78,true)
 for(const s of both){
  const x=s*3.625
  g.lancet(x,0,base,3.25,h-drop,1.103,sill,rise*.782,true,false,.78,true)
  g.box(x,.39,H-drop,3.25,.78,drop,K.C.stone,K.C.rock)
 }
 g.box(0,-.069,base+sill-.249,10.59,.491,.179,pale)
 g.box(0,-.214,base+sill-.317,10.77,.31,.089,K.gold,metal)
}

// Freestanding outer order. Loft the pointed soffit into the same
// springers that support the swept slate hood. Keep the passage open.
function porch(g,K,H,rose){
 const {trim,gold,C,lantern,lift}=K
 const y=rose?-3.04:-2.36
 const spring=3.61,rise=2.508,r=2.636
 const ridge=6.98+(H-11.5)*.253,span=4.67
 const head=pointed(0,spring,r,rise,32)
 const hood=x=>ridge-(ridge-4.31)*Math.abs(x/span)*(1+lift*.42*(1-Math.abs(x/span)))
 const top=sample(32,i=>{
  const [x]=head(i)
  return [x,hood(x)-.15]
 })
 const outer=[[ -span,hood(span)-.15],...top,[span,hood(span)-.15]]
 const along=[0]
 for(let i=0;i<outer.length-1;i++){
  const [x,z]=outer[i],[u,h]=outer[i+1]
  const v=y-.443,b=.102,unit=repeats[C.tile]
  along.push(along[i]+Math.hypot(u-x,h-z))
  const panel=[[x,v,z+.15],[u,v,h+.15],[u,b,h+.15],[x,b,z+.15]]
  const uv=panel.map(([,t],j)=>[t/unit,-along[i+(j===1||j===2?1:0)]/unit])
  g.face(panel,C.tile,C.roof,uv)
  const low=i===0||i===outer.length-2?[[x,spring],[u,spring]]:[head(i-1),head(i)]
  g.prism([...low,[u,h+.11],[x,z+.11]],y,-y+.047,trim)
 }
 // A folded ridge over the two upper slates. Let the face of the
 // coping hide the bed of the return, without a doubled fascia.
 const pitch=(ridge-hood(.5))/.5
 const cap=t=>[[-.333,-.333*pitch-.038],[.333,-.333*pitch-.038],[.235,.172-.235*pitch],[0,.228],[-.235,.172-.235*pitch]].map(([x,z])=>[x,t,z+ridge])
 g.loft(cap(.056),cap(y-.51),metal,gold)
 moulding(g,outer,y+.012,.397,.473,C.edge)
 moulding(g,outer,y-.46,.122,.107,gold,false,metal)
 for(const [d,v,t,col,mat] of [[.031,-.035,.174,pale,stone],[.198,-.13,.192,shadow,stone],[.347,-.222,.122,gold,metal]]){
  const path=sample(32,i=>head(i,d))
  moulding(g,path,y+v+.059,t,.174,col,false,mat)
 }
 for(const s of both){
  const x=s*3.535
  g.box(x,y/2,-.125,1.799,-y+.034,spring+.116,C.stone,C.rock)
  g.box(x,y/2-.023,-.131,2.045,-y+.389,.754)
  g.box(x,y/2-.031,.576,1.989,-y+.362,.212,pale)
  g.box(x,y/2-.08,spring-.24,2.159,-y+.56,.25,trim)
  g.box(x,y/2-.079,spring-.29,2.076,-y+.492,.071,gold,metal)
  for(let i=0;i<3;i++){
   const u=s*(r+.072+i*.33),v=y-.065-i*.133
   g.band(u,v,.721,.141,spring-.736,trim,stone,10)
   for(const z of [.764,spring-.311]){
    g.drum(u,v,z,.147,.174,.18,pale,stone,8)
    g.band(u,v,z+.179,.171,.078,gold,metal,8)
   }
  }
  const u=s*3.957
  g.box(u,y-.216,.629,.598,.63,3.01,trim)
  g.bar([u,y-.429,2.57],[u,y-1.068,2.57],.154,.164,C.edge,metal)
  lantern(g,u,y-1.046,2.63,.459)
  if(rose)pinnacle(g,K,u,y-.178,4.218,.474,H*.177)
 }
 const center=(ridge+spring+rise)*.5
 const radius=Math.min(.389,(ridge-spring-rise)*.175)
 g.prism([[-radius,center],[0,center-radius],[radius,center],[0,center+radius]],y-.207,.234,C.edge)
 g.star(0,y-.214,center,radius*.916)
 g.box(0,y/2,-.196,5.682,-y+.795,.227,pale)
}

// Short corbelled crowns sit on the two outer buttresses. The drum
// steps out towards the court, keeping the tiled cap clear of the eaves.
function crown(g,K,x,z,r,h,flag){
 const {C,trim,gold}=K,y=-1.623
 const rim=(a,b,c,d,col=trim,mat=stone)=>g.drum(x,y,z+a,b*r,c*r,d,col,mat,8,PI/8)
 rim(-.63,.62,1.07,.68)
 rim(.05,1.117,1.163,.164,gold,metal)
 rim(.214,1.186,1.186,.214)
 rim(.428,1.081,1.081,1.89,C.stone,C.rock)
 // The blind lights are seated in the eight flat faces of the drum.
 const d=r*1.081*cos(PI/8)
 for(let i=0;i<8;i++){
  const a=i*PI/4
  const map=(u,v,w)=>[x+cos(a)*u+sin(a)*(d+v),y+sin(a)*u-cos(a)*(d+v),z+w]
  const w=r*.234
  const q=[[-w,.712],[w,.712],[w,1.643],[0,2.064],[-w,1.643]]
  g.face(q.map(([u,h])=>map(u,.009,h)),'Pigment',C.edge)
  const rib=(u,h)=>map(u,.086,h)
  const inner=q.map(([u,h])=>rib(u*.811,1.38+(h-1.38)*.886))
  const outer=q.map(([u,h])=>rib(u*1.093,1.38+(h-1.38)*1.027))
  g.loft(outer,inner,metal,gold,false)
  for(const loop of [outer,inner.slice().reverse()]){
   const seat=loop.map(([u,v,h])=>[u-.099*sin(a),v+.099*cos(a),h])
   g.loft(seat,loop,metal,gold,false)
  }
  g.bar(map(0,.054,.718),map(0,.054,1.976),.066,.052,trim,stone)
 }
 rim(2.213,1.091,1.19,.169)
 rim(2.382,1.201,1.201,.105,gold,metal)
 pinnacle(g,K,x,y,z+2.604,1.109*r,h,flag)
}
function pier(g,K,x,y,H,R,height,flag,turret){
 const {C,trim,gold}=K
 const w=R*1.537
 g.box(x,y*.5,-.225,w,-y+.602,H+(turret?-.069:.307),C.stone,C.rock)
 g.box(x,y*.5-.163,-.19,w+.352,-y+1.09,1.681)
 g.box(x,y*.5-.16,1.456,w+.387,-y+1.041,.271,pale)
 for(const s of both){
  const u=x+s*w*.368
  g.band(u,y-.331,1.68,.175,H-2,trim,stone,8)
  for(const z of [1.709,H-1.016])g.drum(u,y-.331,z,.213,.265,.246,gold,metal,8)
 }
 g.box(x,y*.5-.13,H-.78,w+.232,-y+1.024,.387,trim)
 g.box(x,y*.5-.157,H-.405,w+.26,-y+1.03,.126,gold,metal)
 if(turret)crown(g,K,x,H,R,height,flag)
 else pinnacle(g,K,x,y*.683,H+.192,R,height,flag)
}
const middle=5.25
// On an 18 or 20 m front, narrow the outer piers and lights together
// so the jambs and standards stay visible between their shafts.
const flankRadius=side=>Math.min(1.664,.724+.345*(side-3.75))
function shoulders(width,H,door,rot,vault){
 const side=width/2-middle
 return both.map(s=>{
  const at=door.slice()
  at[rot%180?1:0]+=s*(middle+side/2)*(rot>=180?-1:1)
  return Math.min(H-.87,vault.headroom(at,rot,flankRadius(side),3.56,false))
 })
}
function facade(g,K,width,H,style,linked,mode,flanks){
 const {C,gold,trim,real}=K,sun=style==='sunburst',rose=sun||style==='radiant'
 const base=6.3,half=(H-base)/2,z=H-half
 const mid=middle,side=width/2-mid
 const inset=Math.min(.562,.185+.184*(side-3.75))
 const outerRadius=Math.min(1.089,.728+.17*(side-3.75))
 g.lancet(0,0,0,mid*2,base,2.34,0,2.41,false,true)
 if(rose){
  // The splayed reveal projects inside at 1.089 times the glass
  // radius. Fit its outer edge below the actual soffit of the vault.
  const radius=flanks?(half-.35)/1.089:half*.905
  wheel(g,K,z,half,radius,mode,sun)
  for(const s of both)g.box(s*(mid+half)/2,.39,base,mid-half,.78,H-base,C.stone,C.rock)
 }else lights(g,K,base,H)
 const arc=pointed(0,z,5.088,half+.597,36)
 const frame=[[ -5.088,1.116],...sample(36,j=>arc(j)),[5.088,1.116]]
 moulding(g,frame,.056,.501,.634,trim)
 moulding(g,frame,-.572,.172,.131,gold,false,metal)
 for(const s of both){
  const x=s*(mid+side*.5)
  const l=x-side/2,u=x+side/2
  const span=b=>g.wall([[l,b],[u,b],[u,H],[l,H]],0,.78)
  // Deep standards over a solid bay. Collegiate and historical
  // stone halls take daylight through the flanks instead.
  if(rose&&!real){
   span(0)
   const clear=side-2*(inset+outerRadius*.77)
   const w=Math.min(3.524,clear*.87),h=H*.654,t=H-2.77
   const R=clear*.5+.057
   const tracery=pointed(x,H-3.219,R,2.278,20)
   const field=[[x-R,2.425],...sample(20,i=>tracery(i)),[x+R,2.425]]
   g.prism(field.slice().reverse(),-.084,.132,pale)
   moulding(g,field,-.018,.249,.316,trim)
   moulding(g,field,-.328,.062,.086,gold,false,metal)
   g.banner(x,-.633,t,w,h,C.rock==='Limestone'?'035173':C.cloth)
   g.box(x,-.182,2.199,2*R+.392,.629,.298,trim)
  }else{
   const h=flanks?flanks[s>0?1:0]:H-.87
   g.lancet(x,0,0,side,h,flankRadius(side),2.47,3.56,true,false,.78,true)
   span(h)
   g.box(x,-.096,1.603,side,.605,.322)
  }
  const length=width/2-2.416
  g.box(s*(2.416+length*.5),.124,-.181,length,1.056,.918,trim)
  g.box(s*(2.416+length*.5),.113,.698,length+.064,1.206,.23,pale)
  pier(g,K,s*5.309,-1.104,H+.413,.874,rose?H*.306:2.73)
  pier(g,K,s*(width/2-inset),-1.947,H-.203,outerRadius,sun?H*(s===1?.49:.341):rose?H*.431:H*.578,!real&&s===1,sun)
 }
 // Break the string course around the big light. It must never
 // cross either the tracery or the gold rim of a large wheel.
 for(const s of both)g.box(s*(mid+side/2),.027,H-.327,side+.112,.977,.418)
 if(!linked)porch(g,K,H,rose)
}

// A paired flight in the radiant order and a single arch with a
// shorter pinnacled pier in the collegiate order. The bearing points
// move with the aisle, while the stone sections keep a human scale.
function flyer(g,K,H,order){
 const {trim,gold,real,C}=K,rose=order==='radiant'||order==='sunburst'
 const y=rose?-3.103:-2.56,z=H*(rose?.608:.475)
 const pier=(v,h,r)=>{
  g.box(0,v,-.147,r*1.63,r*1.78,h+.128,C.stone,C.rock)
  g.box(0,v,-.217,r*2.17,r*2.21,1.694,trim)
  for(const a of [1.433,h-.716]){
   g.box(0,v,a,r*2.19,r*2.202,.256,pale)
   g.box(0,v,a+.249,r*2.072,r*2.116,.132,gold,metal)
  }
  for(const s of both)g.band(s*r*.651,v-r*.8,1.652,.19,h-2.211,trim,stone,8)
  pinnacle(g,K,0,v,h+.084,r*1.113,(v===y?.29:.347)*H)
 }
 pier(-.067,H,.86)
 pier(y,z,.782)
 const arch=(a,b)=>{
  const band=(d,r,h,col,mat)=>sweep(g,sample(14,i=>{
   const t=i/14
   const v=y+.23+(-y-.48)*t,q=a+(b-a)*(1-(1-t)**1.904)
   return section(r,h,.065).map(([x,u])=>[-x,v,q+u+d])
  }),col,mat)
  band(0,.356,.577,trim,stone)
  band(.539,.468,.121,pale,stone)
  band(.691,.417,.067,gold,metal)
 }
 arch(z-1.346,H-1.541)
 if(rose)arch(z-3.98,H*.664)
 if(!real){
  g.banner(0,y-1.13,z-1.113,1.07,z*.568)
  g.box(0,y-.959,z-1.062,1.381,.381,.166,gold,metal)
 }
}
// Work inside the solved gable, not an ideal triangle. The inner
// borders of the rake turn with each metre of the swept roof.
function gable(g,C,top,L,peak,front){
 const rose=front==='radiant',h=top(peak)
 const gold=C.metal
 const line=sample(L,i=>[i,top(i)-.434])
 moulding(g,line,-.142,.597,.334,C.edge)
 moulding(g,line,-.468,.242,.135,gold,false,metal)
 const u=peak
 const diamond=(x,z,w,d,y,c)=>{
  const points=[[x,z-d],[x+w,z],[x,z+d],[x-w,z]]
  const panel=v=>points.map(([x,z])=>[x,v,z])
  g.loft(panel(-.04),panel(y),'Pigment',c)
  moulding(g,points,y+.007,.127,.1,gold,true,metal)
 }
 const sigil=(x,z,r,y)=>{
  const at=i=>{
   const a=i*PI/8,d=r*(i%2?.231:i%4?.559:1)
   return [x+d*cos(a),y,z+d*sin(a)*1.62]
  }
  for(let i=0;i<16;i++)g.face([[x,y-.31,z],at(i),at(i+1)],metal,i%2?gold:pale)
 }
 if(front==='sunburst'){
  // Faceted rays terminate against the actual curved rake. Step the
  // shorter rays inwards to leave stone visible behind the longer ones.
  const z=.286*h,w=Math.min(1.42,h*.146,L*.068)
  for(let i=-6;i<=6;i++){
   const x=u+Math.min(u,L-u)*i*.132
   const end=top(x)-1.056
   if(end<=.53)continue
   const ray=t=>[u+(x-u)*t,z+(end-z)*t]
   const [x1,z1]=ray(i%2?.731:1)
   const dx=x1-u,dz=z1-z,len=Math.hypot(dx,dz)
   if(len<.26)continue
   const blade=(a,b,width,col,mat)=>{
    const p=y=>[[u,y,z],[x1+dz*width/len,y,z1-dx*width/len],[x1-dz*width/len,y,z1+dx*width/len]]
    g.loft(p(a),p(b),mat,col)
   }
   blade(-.023,-.138,.185,C.trim,stone)
   blade(-.134,-.232,.083,gold,metal)
  }
  diamond(u,z,w,w*1.43,-.31,C.cloth)
  sigil(u,z,w*.739,-.315)
 }else if(rose){
  // Let the stone around the real window breathe. A single enamel
  // lozenge carries the compass high above its pierced crown.
  const w=Math.min(2.08,h*.174),z=h*.502
  diamond(u,z,w,h*.312,-.127,C.edge)
  sigil(u,z,w*.811,-.128)
  for(const s of both){
   const end=u+s*Math.min(6.68,L*.319)
   const arc=sample(16,i=>{
    const t=i/16
    return [end+(u+s*w*.89-end)*t,.047+h*.514*(t*.43+.57*t*t)]
   })
   if(arc.some(([x,z])=>top(x)<z+.611))continue
   moulding(g,arc,-.104,.355,.237,C.trim)
   moulding(g,arc,-.327,.104,.086,gold,false,metal)
  }
 }else{
  // An abbreviated blind arcade echoes the three open lights below.
  const step=Math.min(2.39,L*.119)
  let reach=0
  for(let i=-1;i<=1;i++){
   const x=u+step*i,w=.393*step
   const height=Math.min(top(x-w),top(x+w))-.959
   if(height<3)continue
   const arch=pointed(x,height-1.635,w,1.635,20)
   const frame=[[x-w,1.04],...sample(20,i=>arch(i)),[x+w,1.04]]
   const panel=v=>frame.slice().reverse().map(([x,z])=>[x,v,z])
   g.loft(panel(-.05),panel(-.103),'Pigment',i?C.edge:C.cloth)
   moulding(g,frame,-.084,.272,.309,C.trim)
   moulding(g,frame,-.389,.062,.091,gold,false,metal)
   sigil(x,(height+1)*.5,Math.min(w*.813,(height-1.35)*.24),-.104)
   reach=Math.max(reach,Math.abs(step*i)+w+.27)
  }
  if(reach)moulding(g,[[u-reach,1.07],[u+reach,1.07]],-.074,.214,.395,pale)
 }
}
module.exports={facade,flyer,styles,gable,shoulders}
