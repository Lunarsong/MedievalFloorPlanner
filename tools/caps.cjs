// Cover and ridge detailing are independent of the frame and wall palette.
const {section,sweep,steps,arc}=require('./timber.cjs')
const heritage=r=>r.palette==='natural'||r.palette==='tudor'
function finish(r){
 if(r.trim&&r.trim!=='auto')return r.trim
 if(r.palette==='copper')return 'copper'
 if(!r.storybook)return 'lead'
 if(heritage(r))return r.palette==='tudor'?'oak':'lead'
 return 'gilt'
}
const cover=r=>r.cover&&r.cover!=='auto'?r.cover:r.palette==='blue'?'lapis':['clay','copper','heather'].includes(r.palette)?r.palette:'slate'
const metals={hewn:['d89854','926042'],capped:['d69956','d4ad71'],channel:['8096a7','c5a571'],lead:['667889','b4c1be'],gilt:['405067','ecb253'],copper:['397970','e2a263'],oak:['d89155','694938']}
const tiles={
 royal:['RoyalSlate','ffffff',['2f3559','414c84','51649d','889bcb']],
 plum:['RoyalSlate','ee9ffb',['3e285c','53357a','75468f','a277bd']],
 slate:['Slates','9fbadb',['32394b','4b5869','536478','758798']],
 clay:['ClayTile','ffffff',['703341','973e3d','ac4d42','dd7b55']],
 lapis:['BlueTile','ffffff',['343567','424784','4c518c','656bab']],
 heather:['BlueTile','e092ea',['412653','593173','68398a','9963b9']],
 copper:['Slates','62f2cb',['25443f','336561','41766a','62a18d']]
}
function applyFinish(mesh,r){
 const [mat,color,lip]=tiles[cover(r)],old=tiles.lapis[2]
 const [main,edge]=metals[finish(r)]
 // Keep the raised silhouette in the historic palettes. The enamel
 // becomes an iron boss with pewter or aged brass inlay.
 const traditional=r.storybook&&heritage(r)&&r.trim==='auto'
 const materials=[],tints=[]
 for(let i=0;i<mesh.faces.length;i++){
  let m=mesh.materials[i],t=mesh.tints[i]
  if(m==='Slates'){m=mat;t=color}
  else if((m==='Pigment'||m==='SlateEdge')&&old.includes(t))t=lip[old.indexOf(t)]
  else if(m==='Metal'&&['5f7889','7b9296','647e87'].includes(t)){
   t=main;if(isTimber(finish(r)))m='Oak'
  }else if(m==='Metal'&&['dea655','b89249','c69a54'].includes(t))t=edge
  if(traditional&&m==='Metal'){
   if(['1f465f','55384a','59413c'].includes(t))t='413b36'
   if(['ffbc46','eda43e','ffdb70','ffac3d','ffdd78','fca839','ffda6d'].includes(t))
    t=r.palette==='tudor'?'b69870':'aab4b0'
  }
  materials.push(m);tints.push(t)
 }
 return {...mesh,materials,tints}
}
const isTimber=k=>k==='oak'||k==='hewn'
function treatment(opts,type){
 const key={hip:'hipTrim',valley:'valleyTrim',edge:'edgeTrim'}[type]
 const choice=opts[key]&&opts[key]!=='auto'?opts[key]:finish(opts)
 return type==='valley'&&choice==='capped'?'channel':choice
}
const mix=(a,b,t)=>a.map((x,k)=>x+(b[k]-x)*t)
// Sweep a single section and a single grain field along a whole fold.
// Retain every surveyed joint. Width, camber and twist change continuously
// in path distance, including where the original grid triangles met.
function run(g,path,n,type,opts,drape=()=>0,caps=[true,true],bed=true,free=[false,false]){
 const style=treatment(opts,type),wood=isTimber(style),ditch=type==='valley'
 const {trimWidth=29,trimBow=0,trimTwist=0}=opts,[main,accent]=metals[style]
 const stations=[0]
 for(let i=1;i<path.length;i++)stations.push(stations[i-1]+Math.hypot(...path[i].map((v,k)=>v-path[i-1][k])))
 const L=stations.at(-1)
 if(L<.006)return
 const samples=[0]
 for(let j=1;j<stations.length;j++){
  const len=stations[j]-stations[j-1],count=Math.max(1,Math.ceil(len/.218))
  for(let k=1;k<=count;k++)samples.push((stations[j-1]+len*k/count)/L)
 }
 const at=t=>{
  const d=t*L
  let i=1
  while(i<path.length-1&&stations[i]<d)i++
  const u=(d-stations[i-1])/(stations[i]-stations[i-1])
  const p=mix(path[i-1],path[i],u)
  if(wood&&!ditch&&path.length>2){
   // Ease only the height between roof samples. Limit the correction
   // to the bearing depth so sharp changes cannot lift the beam clear.
   const slope=j=>(path[j][2]-path[j-1][2])/(stations[j]-stations[j-1])
   const d=slope(i),s0=i>1?(slope(i-1)-d)/2:0,s1=i+1<path.length?(slope(i+1)-d)/2:0
   const change=u*(1-u)*(s0*(1-u)-s1*u)*(stations[i]-stations[i-1])
   p[2]+=Math.max(-.044,Math.min(.044,change))
  }
  return [p,i-1,u]
 }
 const scalar=trimWidth*.01,seat=.033+Math.max(0,scalar-.42)*.29
 const placed=(p,u,v)=>[p[0]+n[0]*u,p[1]+n[1]*u,p[2]+v]
 // A saddle is a folded shell that seats on both real slopes. Keep the
 // recipe key 'capped' for older houses. There is no central support mesh.
 if(style==='capped'){
  const lip=tiles[cover(opts)][2],half=scalar*.635
  const extra=free.map(end=>end?Math.max(.169,scalar*.49):0)
  const total=L+extra[0]+extra[1],count=Math.max(1,Math.round(total/(scalar*1.69)))
  const tile=(d,k)=>{
   const t=Math.max(0,Math.min(1,d/L)),[p,i,u]=at(t)
   // Extend only across a free verge. Ends against taller walls stay put.
   p[0]+=n[1]*(d-t*L);p[1]-=n[0]*(d-t*L)
   const point=(s,x,h)=>{
    const a=x*half*s*k
    const slope=Math.min(0,drape(u,s,a,i))
    return placed(p,a,slope+scalar*h*k)
   }
   const wing=s=>[point(s,.94,-.052),point(s,1,.013),point(s,1,.193),
     point(s,.903,.285),point(s,.175,.382)]
   return [point(1,0,-.052),...wing(1),point(1,0,.393),...wing(-1).reverse()]
  }
  // Close each half separately so the end triangles follow the fold.
  const seal=(r,start,tint)=>{
   for(const side of [1,-1])for(let j=1;j<6;j++){
    const tri=[r[0],r[(12+side*j)%12],r[(12+side*(j+1))%12]]
    g.face((side>0)===start?tri.reverse():tri,'SlateEdge',tint)
   }
  }
  const len=total/count
  for(let j=0;j<count;j++){
   const a=j*len-extra[0],b=a+len,A=tile(a,.947),B=tile(a+.09*len,1.038),D=tile(b,.947)
   if(!j&&caps[0])seal(A,true,lip[1])
   g.loft(A,B,'SlateEdge',lip[3],false)
   let last=B
   for(const d of [...samples.map(t=>t*L).filter(t=>t>a+.091*len&&t<b-.101*len),b-.1*len]){
    const next=tile(d,1.012)
    g.loft(last,next,'SlateEdge',lip[j%3===0?2:1],false);last=next
   }
   g.loft(last,D,'SlateEdge',lip[0],false)
   if(j===count-1&&caps[1])seal(D,false,lip[1])
  }
  return
 }
 if(ditch&&bed){
  // A recessed, folded trough between the two raised seams. The bed
  // follows the adjacent roof slopes and turns up at both outer edges.
  const W=scalar*.415
  for(const sign of [-1,1]){
   const ring=t=>{
    const [p,i,u]=at(t),dist=W*sign,h=drape(u,sign,dist,i)
    const q=[[0,.013],[dist,h+.013],[dist,h+.033],[0,.033]].map(([x,y])=>placed(p,x,y))
    return sign>0?q:q.reverse()
   }
   sweep(g,samples.map(ring),wood?'817971':main,'Metal')
  }
 }
 for(const sign of ditch?[-1,1]:[0]){
  const w=scalar*(ditch?(style==='channel'?.033:style==='hewn'?.167:.118):style==='hewn'?.5:wood?.381:.315)
  const h=ditch?w*.95:style==='hewn'?w*.88:wood?w*.901:w*.684
  const profile=(t,x,y)=>{
   const [p,i,u]=at(t),pulse=arc(t)
   const theta=trimTwist*Math.PI/180*Math.sin(t*2*Math.PI)*(ditch?.53:1)
   const lateral=x*Math.cos(theta)-y*Math.sin(theta),high=x*Math.sin(theta)+y*Math.cos(theta)
   const offset=sign*scalar*.396
   const z=ditch?drape(u,sign,offset,i)+.032+h*.57:wood?seat:h*.52
   return placed(p,lateral+offset,high+z+trimBow*.01*pulse*(ditch?.15:.43))
  }
  const ring=(t,extra=0)=>{
   const k=wood?1+.135*(2*t-1)**4:1
   return section(w*k+extra,h*k+extra).map(([x,y])=>profile(t,x,y))
  }
  const sections=samples.map(t=>ring(t))
  // Carry the body, bevels and grain across the verge in the same sweep.
  // Only the two actual cuts receive end grain. No cap at the flare root.
  if(wood)for(const t of [0,1]){
   const sign=t?1:-1,dx=n[1]*sign,dy=-n[0]*sign
   const carved=opts.carving==='compass'&&free[t]
   const width=w*1.135
   const length=carved?.236+scalar*.94:.17+.23*scalar
   const endRing=(v,pad=0)=>{
    const eased=v*v*(3-2*v)
    const scale=1+(carved?.364*eased-.087*Math.max(0,10*v-9):-.047*v**8)
    const lift=carved?scalar*.43*v*v:0
    const [o]=at(t)
    return section(width*scale+pad,h*1.135*scale+pad).map(([a,b])=>
     placed([o[0]+dx*v*length,o[1]+dy*v*length,o[2]+lift+seat],a,b))
   }
   if(free[t]){
    const extra=(carved?[.18,.37,.56,.74,.9,1]:[.5,.84,1]).map(v=>endRing(v))
    if(t)sections.push(...extra)
    else sections.unshift(...extra.reverse())
    if(carved){
     const p=at(t)[0]
     require('./fantasy.cjs').compass(g,[p[0]+dx*length,p[1]+dy*length,p[2]+seat+scalar*.43],dx,dy,h*6.6)
     if(opts.bands==='bound'){
      const strap=[.38,.41,.51,.54].map(v=>endRing(v,.013))
      sweep(g,t?strap:strap.reverse(),accent,'Metal')
     }
    }
   }
   if(caps[t]){
    const cut=t?sections.at(-1):sections[0]
    const uv=section(w,h).map(([x,y])=>[.5+.467*x/w,.5+.467*y/h])
    g.face(t?cut:cut.slice().reverse(),'CutOak','efc698',t?uv:uv.reverse())
   }
  }
  sweep(g,sections,main,wood?'Oak':'Metal',false,!wood&&caps[0],!wood&&caps[1])
  if(style!=='channel'&&(opts.bands==='bound'||(!wood&&opts.bands!=='none'))){
   const count=Math.max(1,Math.round(L/(wood?1.72:1.18)))
   for(let i=0;i<count;i++){
    const mid=(i+.5)/count,z=Math.min(.16/count,(ditch?.019:wood?.041:.027)/L)
    sweep(g,[ring(mid-z,.004),ring(mid-.73*z,.013),ring(mid+.73*z,.013),ring(mid+z,.004)],accent,'Metal')
    if(!ditch){
     const a=ring(mid,.013),p=mix(a[4],a[5],.5)
     g.bar([p[0],p[1],p[2]-.011],[p[0],p[1],p[2]+.016],.033,.033,wood?'f0ae54':'654d45','Metal')
    }
   }
  }
 }
}
function raised(g,a,b,n,ditch,opts,drape,caps){
 run(g,[a,b],n,ditch?'valley':'ridge',opts,drape,caps,false)
}
// Assemble each maximal straight path, even when triangle winding changes.
function folds(g,joints,all,xy,pos,depth,opts,abuts){
 const seen=new Set()
 const parallel=(f,k)=>f.type===k.type&&Math.abs(f.n[0]*k.n[0]+f.n[1]*k.n[1])>.99999
 for(const f of all){
  if(seen.has(f))continue
  const chain=[f],path=[f.a,f.b]
  seen.add(f)
  for(const reverse of [false,true]){
   if(reverse)path.reverse()
   for(;;){
    const key=xy(path.at(-1)),items=joints.get(key).items
    // Continue the ridge straight through a branch valley at a T junction.
    const k=items.find(t=>!seen.has(t)&&parallel(t,f))
    if(!k)break
    path.push(xy(k.a)===key?k.b:k.a)
    seen.add(k);chain.push(k)
   }
  }
  path.reverse()
  const {n}=f
  const slope=(i,sign)=>{
   let count=0,sum=0
   for(const other of joints.get(xy(path[i])).items){
    if(!parallel(f,other))continue
    const dot=n[0]*other.n[0]+n[1]*other.n[1]
    const a=dot*sign>0?other.left:other.right
    sum+=n[0]*a[0]+n[1]*a[1];count++
   }
   return sum/count
  }
  const drape=(t,s,d,i)=>d*((1-t)*slope(i,s)+t*slope(i+1,s))
  const free=[path[0],path.at(-1)].map(p=>f.type==='ridge'&&joints.get(xy(p)).items.length===1&&!abuts.has(xy(p)))
  // One override per uninterrupted ridge, including through T junctions.
  // Keys use plan coordinates so pitch, camber and palette edits are stable.
  let config=opts
  if(f.type==='ridge'){
   const ends=[path[0],path.at(-1)].map(p=>p.slice(0,2).join('/')).sort()
   const id='Ridge/'+opts.roofKey+'/'+ends.join('/')
   const local=opts.overrides?.[id]
   config={...opts,...local,trimWidth:local?.ridgeWidth??opts.ridgeWidth??opts.trimWidth}
   for(const fold of chain)fold.ridgeId=id
  }
  run(g,path.map(p=>pos(p,depth)),n,f.type,config,drape,undefined,true,free)
 }
}
// Shape the tile nosing separately from its continuous timber fascia.
function edging(g,a,b,n,opts,scale=1,endNormal=n,fascia=true){
 const style=treatment(opts,'edge'),beam=isTimber(style)
 const w=(opts.trimWidth||29)*.01*scale
 const L=Math.hypot(...a.map((v,k)=>v-b[k]))
 if(L<.008)return
 const ring=(t,rise=0)=>section(w*(beam?.252:.158),w*(beam?.281:.121)).map(([x,y])=>{
  const p=mix(a,b,t),axis=mix(n,endNormal,t)
  return [p[0]+axis[0]*x,p[1]+axis[1]*x,p[2]+y+rise]
 })
 if(fascia&&style!=='capped')sweep(g,steps(3,t=>ring(t,-w*(beam?.144:.064))),metals[style][0],beam?'Oak':'Metal')
 const N=Math.max(2,Math.round(L/.259)),colors=tiles[cover(opts)][2]
 const rim=(t,k)=>section(w*.292*k,w*.135*k).map(([x,y])=>{
  const p=mix(a,b,t),axis=mix(n,endNormal,t)
  return [p[0]+axis[0]*x,p[1]+axis[1]*x,p[2]+y+w*.154]
 })
 for(let i=0;i<N;i++){
  const a=rim(i/N,.84),b=rim((i+.09)/N,1),c=rim((i+.923)/N,1),d=rim((i+1)/N,.84)
  g.loft(a,b,'SlateEdge',colors[3],false);g.loft(b,c,'SlateEdge',colors[i%2?1:2],false)
  g.loft(c,d,'SlateEdge',colors[0],false)
  if(!i)g.face(a.reverse(),'SlateEdge',colors[1])
  if(i===N-1)g.face(d,'SlateEdge',colors[1])
 }
}
function oriel(m,g,r){
 const faces=[],uvs=[],materials=[],tints=[]
 m.faces.forEach((f,i)=>{
  if(m.materials[i]==='Metal'&&f.every(j=>m.verts[j][2]>2.38))return
  faces.push(f);uvs.push(m.uvs[i]);materials.push(m.materials[i]);tints.push(m.tints[i])
 })
 const path=[[-.77,-.032],[-.54,-.716],[.54,-.716],[.77,-.032]]
 // Intersect the two offset lines so each fascia and rolled tile closes
 // on the exact same 3D mitre, including the projecting outside corner.
 const normals=path.slice(1).map(([x,y],i)=>{
  const [a,b]=path[i],l=Math.hypot(x-a,y-b)
  return [(b-y)/l,(x-a)/l]
 })
 const mitre=i=>{
  const n=normals[i-1],m=normals[i]
  if(!n||!m)return n||m
  const d=1+n[0]*m[0]+n[1]*m[1]
  return n.map((x,j)=>(x+m[j])/d)
 }
 const point=([x,y],t,h=0)=>[1+x*(1.207-1.046*t),y*(1.207-1.046*t),2.407+.196*t+.109*t*t+h]
 const config={...r,trimWidth:r.trimWidth*.472,trimTwist:0,trimBow:0}
 for(let j=0;j<3;j++){
  const A=path[j],B=path[j+1],dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy)
  const p=(s,t,h=0)=>point(mix(A,B,s),t,h)
  const uv=([x,y,z])=>[((x-1)*dx+y*dy)/(L*1.471),(y*dx-(x-1)*dy)/(L*1.287)+z*.245]
  for(let i=0;i<6;i++){
   const u=i/6,v=(i+1)/6,top=[p(0,u),p(1,u),p(1,v),p(0,v)]
   g.face(top,'Slates','a7bed3',top.map(uv))
   g.face(top.map(([x,y,z])=>[x,y,z-.068]).reverse(),'Oak','905739')
  }
  edging(g,p(0,0),p(1,0),mitre(j),r,.596,mitre(j+1))
 }
 for(const a of path.slice(1,-1)){
  const L=Math.hypot(...a)
  run(g,steps(6,t=>point(a,t)),[a[1]/L,-a[0]/L],'hip',config)
 }
 // A short ridge returns to the wall and closes the two hips at the crown.
 const top=path.map(a=>point(a,1))
 run(g,[top[1],top[2]],[0,1],'hip',{...config,bands:'none'})
 g.loft(top,top.map(([x,y,z])=>[x,y,z+.055]),'Oak','da995b')
 return {...m,faces,uvs,materials,tints}
}
module.exports={applyFinish,oriel,raised,finish,metals,treatment,run,edging,folds,isTimber,cover,tiles}
