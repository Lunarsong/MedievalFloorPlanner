// Layout owns only the space between buildings. Derive the walk from
// the gate's north threshold and stop before the first occupied plot.
const {paving}=require('./procession.cjs')
const {cos,sin,PI}=Math
const styles={classic:'Automatic',parade:'Lantern walk',parterre:'Formal garden',orrery:'Armillary garden'}
function fit(layout,gate,wall,overlaps){
 const {recipe,blocks,paths,projections,lo,hi}=layout
 const style=recipe.courtStyle||'classic'
 if(!gate||style==='classic'||gate.ports.has('2-used'))return null
 // An irregular footprint, abutment or painted opening can replace the
 // back arch. Only build at an actual centred exit on the outer edge.
 const x=gate.at[0],start=gate.at[1]+gate.delta[1]+gate.extent[1]
 if(!wall.some(e=>e.side==='N'&&!e.f&&e.archway&&e.clearRadius>=2&&
   e.joint[0]+gate.offset[0]===0&&e.joint[1]+gate.offset[1]===start-gate.at[1]))return null
 const obstacles=[...blocks,...paths,...projections]
 const keepClear=(q,margin)=>q.at.every((v,k)=>v-q.half[k]>lo[k]+1&&v+q.half[k]<hi[k]-1)&&
  obstacles.every(o=>o===gate||!overlaps(q,o,o.L&&o.id.split('~').includes(gate.id)?1.5:margin))
 let length=Math.min(66,Math.floor(hi[1]-start-2))
 while(length>=12&&!keepClear({at:[x,start+length/2],half:[4,length/2]},4.75))length--
 if(length<12)return null
 const parts=[{kind:'Walk',at:[x,start+length/2],half:[4,length/2]}]
 const free=q=>keepClear(q,3.25)&&parts.every(p=>!overlaps(p,q,1.06))
 // Keep the instrument off axis. Try the open side of the court first,
 // then slide it away from the gate if a wing occupies that position.
 if(style==='orrery'){
  const sign=x<layout.center[0]?1:-1
  outer:for(const distance of [15,11,8.5])for(const s of [sign,-sign])for(const f of [.71,.54,.84]){
   const t=length*f
   const q={kind:'Sphere',at:[x+s*distance,start+t],half:[3.36,3.36]}
   if(t>7&&free(q)){parts.push(q);break outer}
  }
 }
 const count=Math.max(1,Math.floor(length/10)),bay=length/count
 for(let j=0;j<count;j++)for(const s of [-1,1]){
  const t=(j+.5)*bay
  const garden=style!=='parade'
  const q={kind:garden?'Knot':'Light',at:[x+s*(garden?7.57:6.89),start+t],half:garden?[2.26,3.77]:[1.77,.65],hand:s,variant:garden?j%2:0}
  if(free(q))parts.push(q)
 }
 return {parts,length,x,start}
}
function avenue(g,K,L,style){
 g.box(0,L/2,-.14,8,L,.111,'ccae87')
 const band=(start,end,pattern)=>paving(g,start,end,K.gold,pattern)
 if(L<22||style==='parade')band(0,L)
 else{
  band(0,11,K.C.cloth)
  if(L>22)band(11,L-11)
  band(L-11,L,K.C.cloth)
 }
}
// Clip each corner of the bed and step the top edge in and out to
// catch the light at walking height. The rim sits above the paving.
const outline=(x,y,z,w,d,c)=>[
 [-w+c,-d],[w-c,-d],[w,-d+c],[w,d-c],[w-c,d],[-w+c,d],[-w,d-c],[-w,-d+c]
].map(([u,v])=>[x+u,y+v,z])
function light(g,K,x,y,base,high){
 const {gold,trim,C}=K
 const h=high?1.92:.92
 g.band(x,y,base,.523,.214,trim,'Stone',8)
 g.drum(x,y,base+.214,.498,.346,.19,trim,'Stone',8)
 g.drum(x,y,base+.404,.335,.228,h-.404,C.edge,'Stone',8)
 g.band(x,y,base+.443,.339,.063,gold,'Metal',8)
 g.drum(x,y,base+h,.229,.442,.184,trim,'Stone',8)
 g.band(x,y,base+h+.184,.454,.079,gold,'Metal',8)
 K.lantern(g,x,y,base+h+.263,high?.581:.436)
}
// A free-standing standard needs a finished back and no wall brackets.
// Keep the cloth high enough to walk under, even at the pointed hem.
function standard(g,K){
 const {gold,C}=K
 light(g,K,0,0,-.172,true)
 g.band(0,0,3.313,.081,1.455,C.edge,'Metal',8)
 g.band(0,0,4.429,.148,.211,gold,'Metal',8)
 g.drum(0,0,4.755,.134,.012,.372,gold,'Metal',8)
 g.bar([-1.664,0,4.54],[1.664,0,4.54],.087,.093,gold,'Metal')
 for(const s of [-1,1]){
  const x=s*1.064
  g.band(s*1.653,0,4.464,.077,.155,gold,'Metal',8)
  // The shield folds in shallow pleats, with a brass hem and star on both sides.
  const point=(u,h,dy=0)=>[x+u*.96,.043*cos(u*PI*4)+dy,4.54-h*(2.29-.95*Math.abs(u))]
  for(let j=0;j<8;j++){
   const l=j/8-.5,r=l+.125
   for(const [a,b,tint,mat] of [[0,.049,gold,'Metal'],[.049,.953,C.cloth,'Pigment'],[.953,1,gold,'Metal']]){
    const side=y=>[point(l,b,y),point(r,b,y),point(r,a,y),point(l,a,y)]
    const front=side(-.018),back=side(.018).reverse()
    g.face(front,mat,tint);g.face(back,mat,tint)
    if(!j)g.bar(front[0],front[3],.046,.05,gold,'Metal')
    if(j===7)g.bar(front[1],front[2],.046,.05,gold,'Metal')
    if(b===1)g.face([front[0],back[3],back[2],front[1]],mat,tint)
   }
  }
  for(const dir of [-1,1]){
   const ray=i=>{
    const r=i%2?.099:i%4?.24:.369
    return [x+dir*r*cos(i*PI/8),-dir*.077,3.541+r*sin(i*PI/8)]
   }
   for(let i=0;i<16;i++)g.face([[x,-dir*.131,3.541],ray(i),ray(i+1)],'Metal',i%2?gold:'ffdf8a')
  }
 }
}
function garden(g,K,variant,orchard){
 const {gold,trim}=K,earth='Earth'
 const course=(w,d,z)=>outline(0,0,z,w,d,.742)
 const rim=(a,b,tint,mat='Stone')=>g.loft(course(...a),course(...b),mat,tint)
 rim([2.14,3.62,-.147],[2.14,3.62,.271],trim)
 rim([2.14,3.62,.271],[2.226,3.731,.364],trim)
 rim([2.226,3.731,.364],[2.226,3.731,.416],gold,'Metal')
 rim([2.226,3.731,.416],[2.157,3.65,.478],trim)
 rim([1.95,3.421,.477],[1.95,3.421,.527],'80984c',earth)
 // Low clipped hedges frame the two flower beds. A central cypress
 // tapers rapidly, leaving the upper storeys visible on the approach.
 for(const s of [-1,1]){
  const y=s*1.676
  const hedge=(w,z)=>outline(0,y,z,w,w-.07,.531)
  g.loft(hedge(1.483,.522),hedge(1.392,.862),'Pigment','25502f',false)
  g.loft(hedge(1.392,.862),hedge(1.218,1.043),'Pigment','779443',false)
  g.loft(hedge(1.218,1.043),hedge(.972,1.058),'Pigment','859d40',false)
  g.loft(hedge(.972,1.058),hedge(.941,.936),'Pigment','486b2b',false)
  g.face(hedge(.941,.936),'Earth','715934')
  for(let j=0;j<14;j++){
   const a=j*2.4,r=.866*Math.sqrt((j+.5)/14)
   const u=r*sin(a),v=y+r*cos(a),z=1.266+.076*sin(j*.914)
   const tint=(variant?['c33943','ed7918','f9abb1']:['bcb6ee','6456c8','a252b0'])[j%3]
   // Pointed leaves below five scalloped petals. Vary the tilt of
   // each bloom without depending on placement or draw order.
   const petal=(i,d,h)=>[u+d*cos(a+i*PI/5),v+d*sin(a+i*PI/5),z+h+.38*d*cos(i*PI/5)]
   const ring=(w,d,h,k)=>Array.from({length:10},(_,i)=>petal(i,i%2?w:d,i%2?h:k))
   const calyx=ring(.056,.056,-.013,-.013)
   const rim=ring(.115,.212,.09,.145)
   const green=j%2?'407a33':'678f32',leaves=ring(.085,.201,-.104,.035)
   g.loft(ring(.04,.04,.934-z,.934-z),leaves,'Pigment',green,false)
   g.loft(leaves,calyx,'Pigment',green,false)
   g.loft(calyx,rim,'Pigment',tint,false)
   g.loft(rim,ring(.051,.051,.059,.059),'Pigment',tint,false)
   g.drum(u,v,z+.032,.063,.042,.085,'ffd66a','Pigment',6)
  }
 }
 if(orchard)require('./orchard.cjs').tree(g,variant,.678)
 else cypress(g,variant)
 light(g,K,-1.407,-2.858,.475,false)
 light(g,K,1.407,2.858,.475,false)
}
function cypress(g,variant){
 const h=variant?4.69:3.68
 g.band(0,0,.518,.132,1.79,'63462d','Chestnut',7)
 for(let j=0;j<6;j++){
  const a=j/6,w=.824*(1-a)**.74
  const p=(i,r,z)=>[cos(i*PI/6)*r,sin(i*PI/6)*r,1.235+h*a+z]
  for(let i=0;i<12;i++){
   const edge=k=>p(k,w*(1+.114*sin(k*2.65+j)),.112*sin(k*4.11+j))
   const q=p(i+.44,w*.714,.478),tip=p(i,0,Math.min(1.838,h*(1-a)))
   const t=['134431','19533c','28693b','417d43','658940','8d9e48']
   g.face([edge(i),edge((i+1)%12),q],'Pigment',t[Math.max(0,j-1)])
   g.face([edge(i),q,tip],'Pigment',t[j])
   g.face([q,edge((i+1)%12),tip],'Pigment',t[Math.min(5,j+1)])
   g.face([edge((i+1)%12),edge(i),p(i,0,.146)],'Pigment','1e4028')
  }
 }
}

function sphere(g,K){
 const {gold,C,trim}=K
 const rim=(z,r,t,h,tint=trim,mat='Stone')=>g.drum(0,0,z,r,t,h,tint,mat,16,PI/16)
 rim(-.161,3.32,3.32,.337)
 rim(.176,3.028,3.028,.189)
 rim(.365,2.797,2.715,.173)
 rim(.534,2.642,2.642,.129,C.edge,'Metal')
 rim(.663,2.65,2.65,.064,gold,'Metal')
 rim(.727,1.811,1.312,.446)
 rim(1.173,1.338,1.138,1.207,C.cloth,'Pigment')
 rim(2.38,1.166,1.59,.257)
 rim(2.637,1.619,1.619,.119,gold,'Metal')
 rim(2.756,1.662,1.63,.178)
 rim(2.934,.96,.846,.234,gold,'Metal')
 for(let i=0;i<8;i++){
  const a=PI*i/4,post=(z,r,t,h,c,m)=>g.drum(1.287*sin(a),1.287*cos(a),z,r,t,h,c,m,8)
  post(.981,.312,.231,1.551,trim,'Stone')
  post(1.185,.341,.341,.113,gold,'Metal')
  post(2.286,.269,.312,.134,gold,'Metal')
 }
 K.armillary(g,5.51,2.424)
 // Two bearings at the lower eighths of the tilted outer ring.
 for(const s of [-1,1]){
  const r=2.424/Math.SQRT2
  const x=r*(s*cos(.15)+sin(.15)*cos(1.46)),y=r*(s*sin(.15)-cos(.15)*cos(1.46)),z=5.51-r*sin(1.46)
  g.bar([s*.619,0,3.092],[x,y,z],.184,.15,C.edge,'Metal')
  g.drum(x,y,z-.124,.198,.168,.248,gold,'Metal',8)
 }
}

function build(court,out,style,orchard){
 const {K,put,lamps}=out
 for(const {kind,at:[x,y],variant=0,hand} of court.parts){
  const make=kind==='Walk'?g=>avenue(g,K,court.length,style):
   kind==='Sphere'?g=>sphere(g,K):kind==='Knot'?g=>garden(g,K,variant,orchard):g=>standard(g,K)
  put('Garden','Court'+kind+'@'+variant,x,kind==='Walk'?court.start:y,0,hand===-1?180:0,()=>K.shape(make))
  if(kind==='Light')lamps.push([x,y,2.64,'warm',22])
  if(kind==='Knot')for(const s of [-1,1])lamps.push([x+s*1.407,y+s*2.858,2.053,'warm',11])
  if(kind==='Sphere')lamps.push([x,y,5.51,'cool',38])
 }
}
module.exports={styles,fit,build}
