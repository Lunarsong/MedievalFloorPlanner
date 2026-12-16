// Masonry and metalwork in metres, Z up. Local fronts point south.
// A module is built once, then shared by its placements in the campus.
const {make,sweep,section,steps}=require('./timber.cjs')
const {metric,repeats,spireUV}=require('./campus-uv.cjs')
const caps=require('./caps.cjs')
const gothic=require('./gothic.cjs')
const castle=require('./castle-work.cjs')
const {sin,cos,PI}=Math,TAU=2*PI
const palettes={
 ashlar:{rock:'Quarry',frame:'natural',roof:'929995',tile:'Slates',cloth:'853c38',stone:'dbdcec',trim:'fff0d9',edge:'483e39',metal:'9f9077'},
 ivory:{rock:'Limestone',frame:'blue',roof:'9edfff',tile:'RoyalSlate',cloth:'562696',stone:'fffdf5',trim:'fffaeb',edge:'184659',metal:'f5b644'},
 midnight:{rock:'Freestone',frame:'blue',roof:'c4d5ff',tile:'RoyalSlate',cloth:'076294',stone:'fff0db',trim:'fff5db',edge:'353253',metal:'edaa42'},
 garnet:{rock:'Freestone',frame:'clay',roof:'f4a49f',tile:'ClayTile',cloth:'99203b',stone:'e5c5a9',trim:'ffefdb',edge:'563b40',metal:'e4a34c'},
 frost:{rock:'Freestone',frame:'copper',roof:'669aaf',tile:'Slates',cloth:'414376',stone:'d7e5f8',trim:'a5b8c9',edge:'384065',metal:'66958b'}
}
const stone='Stone',iron='Metal',oak='Chestnut',paint='Pigment'
const circle=(n,fn)=>Array.from({length:n},(_,i)=>fn(i*TAU/n,i))
const ring=(r,h,n=12,rot=0,x=0,y=0)=>circle(n,a=>[x+r*cos(a+rot),y+r*sin(a+rot),h])
function kit(recipe,localGlass=()=>null){
 const C={...palettes[recipe.palette]},lift=recipe.sweep/100
 if(recipe.cover&&recipe.cover!=='auto')[C.tile,C.roof]=caps.tiles[recipe.cover]
 const rock=C.rock
 const custom=recipe.trim&&recipe.trim!=='auto'
 const roofTrim={trim:custom?recipe.trim:'capped',cover:recipe.cover&&recipe.cover!=='auto'?recipe.cover:
  C.tile==='RoyalSlate'?'royal':C.tile==='ClayTile'?'clay':'slate',trimWidth:custom?recipe.trimWidth:54,bands:'none',carving:recipe.carving}
 const shade=C.edge,trim=C.trim,real=recipe.palette==='ashlar',gold=real?'b8a28b':'f4b658'
 function shape(fn,returns=[],scale=1){
  const openings=[]
  const mesh=make(g=>{
   const {face,loft,bar}=g
   const box=(x,y,z,w,d,h,col=trim,mat=stone)=>{
    const r=t=>[[x-w/2,y-d/2,t],[x+w/2,y-d/2,t],[x+w/2,y+d/2,t],[x-w/2,y+d/2,t]]
    loft(r(z),r(z+h),mat,col)
   }
   const prism=(points,y,d,col=trim,mat=stone)=>{
    const q=u=>points.map(([x,h])=>[x,u,h])
    loft(q(y+d),q(y),mat,col)
   }
   const drum=(x,y,z,r,t,h,col=trim,mat=stone,n=12,rot=0)=>loft(ring(r,z,n,rot,x,y),ring(t,z+h,n,rot,x,y),mat,col)
   const band=(x,y,z,r,h,col=trim,mat=stone,n=12)=>drum(x,y,z,r,r,h,col,mat,n)
   // Map real brick courses continuously around the room, including reveals.
   function wall(poly,y,d,col=C.stone,mat=rock,joined=false){
    // Bed horizontal joints inside the slab. The previous wall head
    // must never occupy the same plane as a walkable threshold.
    const q=v=>poly.map(([x,h])=>[x,v,h===(recipe.storeyHeight??5)?h-.018:h]),a=q(y),b=q(y+d)
    // At an outside turn the adjacent wall owns the exposed face.
    // Rebate the back edge into the joint so the cap cannot share it.
    for(const p of b)if(returns.includes(p[0]))p[0]-=Math.sign(p[0])*.145
    const flat=p=>face(p,mat,col,p.map(([x,_,z])=>[x/3.6,z/3.6]))
    flat(a);flat(b.slice().reverse())
    for(let i=0;i<a.length;i++){
     // Between jambs, neighbouring spandrel strips already share an
     // edge. Closing the two ends here draws a fin through the wall.
     if(joined&&(i===1||i===3))continue
     const j=(i+1)%a.length
     face([a[i],b[i],b[j],a[j]],mat,col)
    }
   }
   function pennant(x,y,z,scale=1){
    bar([x,y,z],[x,y,z+2.78*scale],.068*scale,.068*scale,gold,iron)
    drum(x,y,z+2.73*scale,.132*scale,.018,.466*scale,gold,iron,6)
    for(let i=0;i<6;i++){
     const p=(j,b)=>[x+.462*scale*j,y+.27*scale*sin(j*1.6),z+scale*(2.59-.071*j+.092*sin(j*1.4)-b*(.96-.13*j))]
     const a=[p(i,1),p(i+1,1),p(i+1,0),p(i,0)]
     face(a,paint,i===0?gold:C.cloth)
     face(a.slice().reverse(),paint,i===0?gold:C.cloth)
     if(i===1&&!real)star(x+.659*scale,y+.139*scale,z+2.193*scale,.205*scale)
     bar(p(i,0),p(i+1,0),.037,.044,gold,iron)
    }
   }
   function banner(x,y,z,w,h,cloth=C.cloth){
    bar([x-w*.62,y,z],[x+w*.62,y,z],.09,.09,gold,iron)
    const ribbon=recipe.palette==='ivory'
    const q=(s,t)=>[x+s*w,y-.084*cos(s*6.28)*(ribbon?Math.min(1,t*4):1)-t*.06,z-t*(h-.69*w*Math.abs(s))]
    for(let j=0;j<6;j++){
     const a=j/6-.5,b=(j+1)/6-.5
     if(ribbon){
      const hem=s=>.79-.063*cos(s*6.28)
      const row=(l,u,material,tint)=>face([q(a,u(a)),q(b,u(b)),q(b,l(b)),q(a,l(a))],material,tint)
      row(()=>0,()=>.25,paint,cloth)
      row(()=>.25,hem,paint,cloth)
      row(hem,s=>hem(s)+.025,iron,gold)
      row(s=>hem(s)+.025,()=>1,paint,'088a92')
     }else face([q(a,1),q(b,1),q(b,0),q(a,0)],paint,cloth)
     bar(q(a,1),q(b,1),.058,.054,gold,iron)
    }
    for(const s of [-1,1]){
     if(ribbon){
      const u=s*.491
      bar(q(u,0),q(u,.25),.038,.044,gold,iron)
      bar(q(u,.25),q(u,1),.038,.044,gold,iron)
      drum(x+s*.585*w,y,z-.082,.072,.061,.173,gold,iron,6)
     }else bar(q(s*.478,0),q(s*.478,1),.056,.074,gold,iron)
     bar([x+s*w*.45,y,z],[x+s*w*.45,y+.88,z],.084,.088,shade,iron)
    }
    star(x,y-.206,z-.41*h,.37*w)
    if(!real)hoop([x,y-.163,z-.41*h],.287*w,.012*w,[1,0,0],[0,0,1],gold,iron,16)
   }
   function star(x,y,z,r,back=false){
    const p=(i,a)=>[x+cos(i*PI/8)*a*r,y,z+sin(i*PI/8)*a*r]
    for(let i=0;i<16;i++){
     const R=j=>j%2?.272:j%4?.68:1
     const a=p(i,R(i)),b=p(i+1,R(i+1)),tint=i%2?gold:'ffde86'
     face([[x,y-.105*r,z],a,b],iron,tint)
     if(back)face([[x,y+.105*r,z],b,a],iron,tint)
    }
   }
   // Open arrises and a two-centred pointed head. Both the opening and
   // the wedge-shaped outer stones follow the same crown curve.
   function pane(points,warm,style,columns,edge=warm,tall=false){
    const mode=localGlass()||(recipe.glazing&&recipe.glazing!=='auto'?recipe.glazing:warm?'amber':'clear')
    const pattern=style==='auto'?(real||mode!=='amber'?'plain':recipe.palette==='garnet'?'ruby':'azure'):style
    const {leaded,paneFace}=require('./glass.cjs')
    if(pattern&&pattern!=='plain'&&['clear','amber'].includes(mode))leaded(g,points,mode,pattern,columns,tall)
    else paneFace(g,points,mode,edge)
   }
   function lancet(x,y,b,w,h,r,sill,rise,glazed=false,grand=false,d=grand?.78:.44,traced=false,mitre=0,stacked=false){
    const t=grand?.39:glazed?.126:.245
    openings.push([x,y,r,b+sill])
    const foot=b+sill,top=b+h,spring=top-(grand?.88:.58)-rise
    const rect=(l,a,u,c,joined=false)=>wall([[l,a],[u,a],[u,c],[l,c]],y,d,C.stone,rock,joined)
    for(const s of [-1,1]){
     rect(x+(s<0?-w/2:r),b,x+(s<0?-r:w/2),top)
     box(x+s*(r+t*.5),y-.03,foot,t,.27,spring-foot+t*.05,trim)
     // Stone lining wraps through the reveal to the interior capitals.
     const u=x+s*(r+t*.52)
     box(u,y+d/2+.03,foot,1.13*t,d+.115,spring-foot+.008,trim)
     box(u,y+d+.059,spring-.127,t*1.51,.157,.148,'ebd6ac')
     if(!real&&glazed)box(u,y-.1855,foot,t*.282,.041,spring-foot,gold,iron)
     box(x+s*(r+t*.5),y-.055,spring-.102,t*1.64,.36,.163,'ebd6ac')
    }
    if(sill)rect(x-r,b,x+r,foot,true)
    const n=recipe.type==='hall'&&recipe.hallFront==='radiant'&&recipe.portal==='carved'&&grand?Math.max(16,Math.ceil((r+rise)*3.5)*2):grand?14:r>1.07?12:glazed?6:10
    const curve=gothic.pointed(x,spring,r,rise,n)
    const glass=glazed?[[x-r,y+.143,foot],[x+r,y+.143,foot]]:[]
    for(let i=0;i<n;i++){
     const a=curve(i),b=curve(i+1),p=curve(i,t),q=curve(i+1,t)
     wall([a,b,[b[0],top],[a[0],top]],y,d,C.stone,rock,true)
     prism([curve(i,-.011),curve(i+1,-.011),q,p],y-.178-(i%2)*.018,d+.259+(i%2)*.028,i%3?trim:'f3dfb8')
     // Keep the gilded return inside the arch stone on grazing views.
     if(!real&&glazed)prism([curve(i,t*.69),curve(i+1,t*.69),curve(i+1,t*.96),curve(i,t*.96)],y-.216,.054,gold,iron)
     if(glazed){const p=curve(n-i);glass.push([p[0],y+.143,p[1]])}
    }
    const ornate=traced||w>2.65&&r>=.6&&h>=4&&spring>foot+.53&&w/2-r-t>.205
    if(ornate)gothic.hood({loft,face,box,drum},x,y,spring,curve,n,t,trim,grand)
    if(glazed){
     glass.push([x-r,y+.143,spring])
     // A dark and a warm bay share the same tracery and opening.
     const warm=!real&&(grand||glazed==='warm'||glazed===true&&r>.5)
     const style=mitre||stacked?localGlass('turretGlass'):grand&&recipe.portal==='carved'?'auto':null
     const slender=recipe.type==='hall'&&recipe.storeyHeight>=11.5&&recipe.hallFront&&recipe.hallFront!=='classic'&&grand&&recipe.portal==='carved'
     pane(glass,warm,style,stacked||slender?3:ornate||r>.3?2:1,warm&&!grand,slender)
     const line=(a,p,u,v,t)=>bar([a,y+.14,p],[u,y+.14,v],t,t*1.62,shade,iron)
     if(ornate)gothic.tracery({loft,face,box},x,y,foot,spring,r,rise,grand&&!slender,trim)
     else line(x,foot,x,spring+rise,.081)
     if(!grand&&r>.44&&!ornate){
      const h=spring-foot
      for(const s of [-1,1]){
       // Fold the two arms of the diamond at the same cut. The ends
       // are let into the central mullion and the point meets the jamb.
       const mid=spring-.42*h,l=spring-.65*h,u=spring-.21*h
       const t=.02673*Math.hypot(r,mid-l)/r,d=.02673*Math.hypot(r,u-mid)/r
       const reach=1-(t+d)/(u-l),knee=l+t+(mid-l)*reach
       const corners=[[x,l-t],[x+s*r,mid],[x,u+d],[x,u-d],[x+s*r*reach,knee],[x,l+t]]
       for(const [i,j] of [[0,1],[1,2]]){
        const poly=[corners[i],corners[j],corners[5-j],corners[5-i]]
        prism(s>0?poly:poly.reverse(),y+.1235,.033,shade,iron)
       }
      }
      if(!real)star(x,y+.025,spring-.42*h,.152)
     }
     if(!ornate){
      line(x-r,spring,x+r,spring,.064)
      for(const s of [-1,1])line(x,spring,x+s*r*.77,spring+rise*.5,.048)
     }
     if(grand&&!slender){
      for(const s of [-1,1]){
       line(x+s*r*.5,foot,x+s*r*.5,spring+rise*.357,.098)
      }
      for(let j=1;j<=4;j++){
       const step=(spring-foot)/5,mid=foot+step*j
       line(x-r,mid,x+r,mid,.069)
       // A single mitred diamond per light. Short halls need smaller
       // diamonds to leave daylight between adjacent rows.
       const h=Math.min(r*.35,step*.43),w=r*.226
       for(let i=0;i<4;i++){
        const a=x-r*.75+i*r*.5
        gothic.moulding(g,[[a-w,mid],[a,mid+h],[a+w,mid],[a,mid-h]],y+.166,.047,.056,shade,true,iron)
       }
      }
     }
     if(mitre){
      // The neighbouring bay owns the other half of this angled return.
      const rim=z=>[[-1,-.244],[1,-.244],[1,d+.219],[-1,d+.219]].map(([s,l])=>
       [x+s*Math.min(r+t+.1,w/2-l*mitre-.003),y+l,z])
      loft(rim(foot-.127),rim(foot+.017),stone,'eddaae')
     }else box(x,y+d*.43,foot-.127,2*(r+t+.1),d+.56,.144,'eddaae')
    }
   }
   function hoop(o,r,w,u,v,col=gold,mat=iron,n=36){
    const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
    const q=k=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([a,b])=>o.map((h,i)=>h+(r+w*a)*(u[i]*cos(k*TAU/n)+v[i]*sin(k*TAU/n))+normal[i]*w*b))
    for(let i=0;i<n;i++)loft(q(i),q(i+1),mat,col,false)
   }
   function jewel(x,y,z,r,crystal=false){
    const poly=(a,h)=>ring(a*r,z+h*r,6,.3,x,y)
    if(real&&!crystal){
     drum(x,y,z-1.03*r,r*.41,r*.42,r*1.32,shade,iron,8)
     drum(x,y,z+.29*r,r*.5,.04,r*.73,gold,iron,8)
     return
    }
    loft(poly(.03,-1.28),poly(.63,-.09),'Aether','47d9ff')
    loft(poly(.63,-.09),poly(.47,.41),'Aether','b5ffff')
    loft(poly(.47,.41),poly(.02,1.17),'Aether','69caff')
   }
   const transom=(points,warm)=>{
    const [[l,y,z],[r]]=points
    openings.push([(l+r)/2,y,(r-l)/2,z])
    pane(points,warm&&!real,localGlass('turretGlass'),3)
   }
   fn({face,bar,loft,drum,band,box,prism,wall,pennant,banner,star,lancet,hoop,jewel,transom,pane})
  })
  // A clock stage uses one proportional order at every radius. Scale
  // before metric projection to preserve the masonry course height.
  if(scale!==1)mesh.verts=mesh.verts.map(p=>p.map(u=>u*scale))
  // The smooth faces of a pale stone order keep their cream finish.
  // Use the existing chalk surface only on light carved stone, leaving
  // darker plinths, shadow courses and rough foundations in their own finish.
  if(rock==='Limestone')for(let i=0;i<mesh.materials.length;i++){
   if(mesh.materials[i]===stone&&parseInt(mesh.tints[i].slice(0,2),16)>=224)mesh.materials[i]='Limewash'
  }
  // The furnishing pass needs the aperture even if the pane was removed.
  if(openings.length)Object.defineProperty(mesh,'openings',{value:openings.map(q=>q.map(v=>v*scale))})
  return metric(mesh)
 }
 function lantern(g,x,y,z,r){
  const color=real?'392b28':shade
  // Keep the footing and finial at the original attachment heights.
  // The lights sit behind a rolled lip, with a folded copper rain hood.
  const course=(h,a,b,d,col=color)=>g.drum(x,y,z+h*r,a*r,b*r,d*r,col,iron,8)
  course(0,.68,.81,.136)
  course(.133,.81,.885,.093,gold)
  course(.22,.86,.71,.167)
  course(.329,.784,.784,.046,gold)
  g.drum(x,y,z+.38*r,.59*r,.73*r,1.05*r,'ffb55a','Honey',8)
  for(let i=0;i<8;i++){
   const a=i*PI/4,p=(h,d)=>[x+cos(a)*d*r,y+sin(a)*d*r,z+h*r]
   g.bar(p(.29,.596),p(1.48,.75),.089*r,.089*r,color,iron)
   if(!real){
    // A kite-shaped foot on each upright.
    const kite=t=>[[0,.379],[.123,.507],[0,.788],[-.123,.507]].map(([u,h])=>{
     const [X,Y,Z]=p(h,t+.138*h)
     return [X-sin(a)*u*r,Y+cos(a)*u*r,Z]
    })
    g.loft(kite(.552),kite(.583),iron,gold)
    g.bar(p(1.683,.881),p(2.199,.25),.034*r,.051*r,gold,iron)
   }
  }
  course(1.42,.783,.907,.137)
  course(1.512,.96,1.002,.062,gold)
  course(1.566,1.056,.82,.159)
  course(1.721,.821,.213,.51)
  course(2.226,.262,.219,.115,gold)
  course(2.335,.161,.012,.405)
 }
 function turret(g,x,y,z,r,h){
  g.drum(x,y,z,r*.42,r,h*.29,trim,stone,8)
  g.band(x,y,z+h*.29,r,h*.34,C.stone,rock,8)
  g.band(x,y,z+h*.61,r*1.18,h*.042,gold,iron,8)
  g.drum(x,y,z+h*.65,r*1.32,r*.65,h*.107,C.roof,C.tile,8)
  g.drum(x,y,z+h*.755,r*.65,.052,h*.249,C.roof,C.tile,8)
  g.drum(x,y,z+h,.16,.013,r*.63,gold,iron,6)
 }
 // Each face of an eight-sided tower is an independent, repeatable bay.
 function battlements(g,r,n,z,rich){
  const D=r/cos(PI/n)
  // A flared peripheral corbel leaves the room below at full height.
  const rim=(r,h)=>ring(r,z+h,n,PI/n)
  g.loft(rim(D+.02,-1.38),rim(D+.86,-.39),stone,trim,false)
  g.loft(rim(D+.007,-.397),rim(D+.02,-1.38),stone,trim,false)
  g.drum(0,0,z-.46,D+.93,D+.93,.71,C.stone,rock,n,PI/n)
  g.drum(0,0,z+.21,D+1,D+1,.19,trim,stone,n,PI/n)
  for(let i=0;i<n;i++){
   const a=i*TAU/n,p=(v,d,h)=>[cos(a)*d-sin(a)*v,sin(a)*d+cos(a)*v,z+h]
   const w=Math.tan(PI/n)*(r+.51)
   g.bar(p(-w,r+.51,.661),p(w,r+.51,.661),.71,.612,trim,rock)
   g.bar(p(-w,r+.51,1.05),p(w,r+.51,1.05),.85,.166,trim,stone)
   const count=Math.max(1,Math.round(w/1.14))
   for(let k=0;k<count;k++){
    const v=w*((k+.5)*2/count-1)
    g.bar(p(v,r-.06,-1.78),p(v,r+.633,-.48),.483,.69,'eadabc',stone)
    g.bar(p(v,r+.52,-.84),p(v,r+.52,-.41),.645,.88,trim,stone)
    const half=.54*w/count
    g.bar(p(v-half,r+.512,1.52),p(v+half,r+.512,1.52),.714,.988,C.stone,rock)
    g.bar(p(v-half-.086,r+.512,2.022),p(v+half+.086,r+.512,2.022),.87,.157,'ffe2af',stone)
   }
  }
  if(rich)g.pennant(0,0,z+.3,2.53)
  if(!real)g.band(0,0,z+.204,D+1.075,.127,gold,iron,n,PI/n)
 }
 // One narrow face of a round mural tower. The blind bays alternate with
 // arrow slits and the side that carries the house colours.
 const drumBay=(R,door,level,blind)=>shape(g=>{
  const w=2*R*Math.tan(PI/12)
  if(blind&&!door)g.wall([[-w/2,0],[w/2,0],[w/2,5],[-w/2,5]],0,.54)
  else g.lancet(0,0,0,w,5,door?1.07:.203,door?0:1.68,door?1.42:1.37,!door)
  if(!level&&!door){
   g.box(0,.055,-.18,w+.073,.59,1.19,trim,rock)
   g.box(0,.047,1.01,w+.149,.732,.221,'eddbbb')
  }
  if(level===1&&!door)g.box(0,.08,0,w+.086,.46,.18,'ead8bf')
 })
 const drumCap=R=>shape(g=>battlements(g,R,12,0,true))
 const keepWall=(R,door,f,blank,entry,H=5)=>shape(g=>{
  if(recipe.fortified)return castle.keep(g,{C,trim,gold},R,door,f,blank,H,
   recipe.towerWindows==='auto'?(real?'slit':'lancet'):recipe.towerWindows,f===recipe.floors-1)
  const bays=Math.max(2,Math.round((R-3.5)/3.27)),w=(R-3.5)/bays
  const rows=Math.max(4,Math.round(H/.83)),rise=Math.min(H*.305,1.41)
  if(blank||f===1&&!door)g.wall([[-3.5,0],[3.5,0],[3.5,H],[-3.5,H]],0,.44)
  else g.lancet(0,0,0,7,H,door?1.56:H>=4.5?1.69:.89,door?0:Math.min(1.14,.246*H),rise,!door)
  for(const s of [-1,1]){
   for(let i=0;i<bays;i++)g.lancet(s*(3.5+w*(i+.5)),0,0,w,H,f?Math.min(.86,w*.5-.505):.235,Math.min(1.27,.26*H),rise*.94,true)
   g.box(s*(R-.21),.22,0,.97,1.14,H,trim,stone)
   for(let j=0;j<rows;j++)g.box(s*(R-.15),.23,j*H/rows+.014,1.18+(j%2)*.36,1.39,H/rows-.029,j%3?trim:'ead5b3',stone)
   g.box(s*3.51,.06,0,.74,1.16,H,'ffe3bd',stone)
   // The pier projects below its springer, with a weathering course
   // and a pair of clustered shafts framing the centre bay.
   const p=s*3.51
   for(const j of [-1,1])g.drum(p+j*.276,-.513,0,.144,.137,H-.58,'e2cfb6',stone,8)
   g.box(p,-.173,H-.59,1.03,1.21,.245,trim)
   g.box(p,-.243,H-.367,1.136,1.24,.151,'ebd6ac')
   if(!f){
    g.box(p,-.377,-.2,1.21,1.44,1.33,trim)
    g.prism([[p-.6,1.12],[p+.6,1.12],[p+.335,1.57],[p-.335,1.57]],-1.08,1.12,trim)
   }
   if(!f){
    g.box(s*(R*.5+1.08),-.116,-.186,R-2.16,.72,.976,trim)
    g.box(s*(R*.5+1.08),-.113,.77,R-2.16,.91,.22,'edd7ac')
   }
  }
  g.box(0,.021,H-.32,2*R,.91,.306,trim)
  if(entry){
   for(const s of [-1,1]){
    g.box(s*2.58,-.352,0,.59,.97,H-rise+.1,trim)
    g.box(s*2.58,-.394,H-rise-.16,.841,1.152,.452,trim)
    g.bar([s*2.58,-.621,H-rise+.272],[0,-.621,H+.158],.346,.386,trim,stone)
    g.box(s*2.58,-.725,1.762,.35,1.21,.214,shade,iron)
    lantern(g,s*2.58,-1.233,1.956,.46)
   }
   g.star(0,-.875,H-.065,.614)
  }
  if(f===1){
   if(!door)g.box(0,-.066,.13,2*R,1.1,.24,trim)
   if(!door&&!blank)g.banner(0,-.641,H-.5,Math.min(2.74,H*.6),H-.79)
  }
 })
 // Unroll all eight facets together. A separate bar on every short
 // section would leave overlapping caps at each bend of the hip rolls.
 function octagonalSpire(g,at,ts,rot,width){
  let course=0
  for(let i=1;i<ts.length;i++){
   const a=ts[i-1],b=ts[i],p=at(0,a),q=at(0,b)
   const uv=spireUV(8,repeats[C.tile],p[0],q[0],q[2]-p[2],course)
   for(let j=0;j<8;j++){
    const u=rot+PI*j/4,v=u+PI/4
    g.face([at(u,a),at(v,a),at(v,b),at(u,b)],C.tile,C.roof,uv)
   }
   course=uv[2][1]
  }
  if(!real)for(let i=0;i<8;i++){
   const u=rot+i*PI/4
   sweep(g,ts.map(t=>{
    const [x,y,z]=at(u,t),w=Math.min(width,.254*Math.hypot(x,y))
    return section(w,w).map(([a,b])=>[x+a,y+b,z])
   }),gold,iron)
  }
 }
 // A corner turret sits on a corbel. Keep the band courses level while
 // the cap changes pitch, with a wider bell on the painted variants.
 const bartizan=(flag,proportion=1)=>shape(g=>{
  g.drum(0,0,-5.4,.74,2.19,2.87,trim,stone,8)
  g.band(0,0,-2.53,2.19,6.66,C.stone,rock,8)
  for(const h of [-2.61,-.29,3.72])g.band(0,0,h,2.39,.37,trim,stone,8)
  for(let j=0;j<8;j++){
   const a=PI/8+j*PI/4,v=(d,h)=>[d*cos(a),d*sin(a),h]
   g.bar(v(2.037,.78),v(2.037,2.92),.414,.187,shade,iron)
   for(const h of [.584,2.924])g.bar(v(1.872,h),v(2.227,h),.707,.212,trim,stone)
   g.bar(v(1.51,-4.07),v(2.245,-2.426),.384,.458,trim,stone)
  }
  const height=(real?3.88:6.95)*(recipe.pitch||47)/47*proportion
  const at=(a,t)=>{
   const r=2.673*(1-t)*(1-lift*(real?.5:1.03)*t)+.052
   return [cos(a)*r,sin(a)*r,4.055+t*height]
  }
  octagonalSpire(g,at,[0,.083,.206,.39,.61,.81,1],0,.056)
  g.band(0,0,4,2.758,.135,gold,iron,8)
  g.drum(0,0,4+height,.177,.017,1.07,gold,iron,6)
  if(flag&&!real)g.pennant(0,0,4.53+height,1.298)
 })
 const keepCap=(R,D=R,flag=true)=>shape(g=>{
  if(recipe.fortified){
   g.box(0,0,-.29,2*R+.63,2*D+.63,.39)
   castle.crest(g,{C,trim},R,D)
   if(flag)g.pennant(0,0,.09,3.27)
   return
  }
  g.box(0,0,-.35,2*R+1.19,2*D+1.19,.44)
  for(const s of [-1,1])for(let k=0;k<2;k++){
   const span=k?R:D,offset=k?D:R
   const part=(x,y,z,w,d,h,c,m)=>k?g.box(x,y*s,z,w,d,h,c,m):g.box(y*s,x,z,d,w,h,c,m)
   part(0,offset+.16,.06,span*2,.74,1.07,C.stone,rock)
   part(0,offset+.16,1.08,span*2,.91,.181,trim)
   const n=Math.round(span*.84)
   for(let i=0;i<n;i++){
    const x=span*((i+.5)*2/n-1)
    part(x,offset+.15,1.23,1.31,.723,.85,C.stone,rock)
    part(x,offset+.15,2.05,1.49,.908,.182,'f1d6aa')
    part(x,offset+.08,-1.26,.46,.73,.97,trim)
   }
  }
  if(flag)g.pennant(0,0,.08,3.27)
 })
 const watch=()=>shape(g=>{
  g.drum(0,0,-.3,2.61,2.1,2.89,trim,stone,12,PI/12)
  g.drum(0,0,2.52,2.1,2.1,7.15,C.stone,rock,12,PI/12)
  for(const h of [2.51,6.68])g.band(0,0,h,2.26,.238,trim,stone,12)
  battlements(g,2.05,12,9.77,false)
  for(let j=0;j<12;j++){
   const a=TAU*j/12,x=sin(a)*2.032,y=-cos(a)*2.032
   if(j%3)g.bar([x,y,4.44],[x,y,5.86],.128,.136,shade,iron)
  }
  g.banner(0,-2.41,8.34,1.87,4.76)
  g.box(0,-2.222,2.003,.486,1.416,.292,shade,iron)
  lantern(g,0,-2.785,2.294,.498)
  if(!real)g.band(0,0,9.97,3.16,.192,gold,iron,12)
 })
 // The clock is a readable landmark from the court. Its radius, chapter
 // ring, fingers and twelve hour strokes share a plane perpendicular to Y.
 function clock(g,y,z,r){
  const p=(a,k,d)=>[r*k*sin(a),y-d,z+r*k*cos(a)]
  const ring=k=>circle(32,a=>p(-a,k,.036))
  g.loft(ring(1.03).map(([x,y,z])=>[x,y+.44,z]),ring(1.03),iron,shade)
  for(const [k,t] of [[1,.069],[.9,.018],[.62,.024],[.16,.038]])g.hoop([0,y-.12,z],k*r,t*r,[1,0,0],[0,0,1],gold,iron,48)
  for(let j=0;j<48;j++){
   const h=j%4===0
   g.bar(p(j*TAU/48,.891,.131),p(j*TAU/48,h?.659:.804,.131),.103,h?.126:.053,'fff3af',h?'Honey':iron)
  }
  for(const [a,s,d] of [[.81,.82,.239],[-.92,.538,.386]])g.bar(p(a,-.15,d),p(a,s,d),.122,.153,gold,iron)
  g.star(0,y-.482,z,.45)
 }
 const zenith=R=>shape(g=>{
  const r=R/cos(PI/8)
  for(const [z,a,h,c,m] of [[-.49,.62,.64,trim,stone],[.07,.87,.32,gold,iron],[.34,.26,8,C.stone,rock],[8.32,.63,.39,trim,stone],[8.68,1.01,.374,gold,iron]])
   g.drum(0,0,z,r+a,r+a,h,c,m,8,PI/8)
  g.drum(0,0,9.03,r+.94,r-2.61,2.3,C.roof,C.tile,8,PI/8)
  g.drum(0,0,11.31,r-2.61,2.97,1.81,C.roof,C.tile,8,PI/8)
  g.band(0,0,13.09,3.19,.728,trim,stone,12)
  g.drum(0,0,13.77,3.42,1.21,1.47,gold,iron,12)
  for(let i=0;i<8;i++){
   const a=i*PI/4+PI/8
   turret(g,cos(a)*r,sin(a)*r,-4.57,1.21,18.73)
  }
  if(real){
   g.band(0,0,15.15,.29,1.09,trim,stone)
   g.pennant(0,0,16.22,1.48)
  }else armillary(g,21.56,7.64)
 })
 const dial=R=>shape(g=>{
  clock(g,-R-.422,4.38,3.43)
  for(const s of [-1,1]){
   g.bar([0,-R-.44,9.74],[s*3.62,-R-.44,6.629],.449,.432,trim,stone)
   for(const h of [1.05,7.43])g.star(s*2.96,-R-.36,h,.41)
  }
 })
 const swallow=()=>shape(g=>g.banner(0,-.787,0,2.46,6.17))
 const towerWall=(R,door,level,light)=>shape(g=>{
  const w=2*R*Math.tan(PI/8),r=door?1.51:R*.116
  if(light==='blocked'||light==='standard')g.wall([[-w/2,0],[w/2,0],[w/2,5],[-w/2,5]],0,.44)
  else g.lancet(0,0,0,w,5,r,door?0:1.04,door?1.67:1.14,door?false:light)
  // Close the internal mitres. Recessed bands continue around all corners.
  const strip=(d,h,t,col,mat=stone)=>{
   const row=z=>[[-w/2-d*.4142,-d,z],[w/2+d*.4142,-d,z],[w/2-.1,.22,z],[-w/2+.1,.22,z]]
   g.loft(row(h),row(h+t),mat,col)
  }
  // Projecting angle buttresses stitch the masonry courses together.
  g.drum(w/2,0,0,level?.363:.645,.362,5,'d2c6b4',stone,6)
  g.band(w/2,0,4.47,.49,.44,trim,stone,6)
  g.drum(w/2,0,4.16,.367,.492,.314,trim,stone,6)
  g.band(w/2,0,4.449,.508,.086,gold,iron,6)
  // Interior piers hide the wall mitres and carry the perimeter cornice.
  g.drum(w/2-.186,.452,0,.166,.132,4.39,trim,stone,8)
  g.drum(w/2-.186,.452,4.38,.136,.289,.21,trim,stone,8)
  g.box(0,.407,4.57,w-.31,.366,.129,trim)
  if(!door)g.box(0,.432,0,w-.31,.143,.203,'cbad86',stone)
  if(!real&&level&&!door&&light!=='standard'&&light!=='blocked'){
   g.star(0,-.382,4.536,.191)
  }
  strip(.186,4.67,.314,trim)
  strip(.225,4.73,.067,gold,iron)
  if(!door)strip(level?.105:.31,.008,level?.167:.65,trim)
  if(!level&&!door)strip(.363,.58,.14,'e9cfab')
  if(door)for(const s of [-1,1])g.box(s*(r+.15),-.063,0,.47,.41,.46,trim)
 })
 function armillary(g,h,r){
  for(const [pitch,yaw,s] of [[1.46,.15,1],[.67,.3,.88],[1.31,2.15,.78],[.31,1,.62]]){
   const u=[cos(yaw),sin(yaw),0],v=[-sin(yaw)*cos(pitch),cos(yaw)*cos(pitch),sin(pitch)]
   g.hoop([0,0,h],r*s,.024*r,u,v,gold,iron,48)
   // In ashlar the centre is a metal spindle. Tie every graduated
   // ring to it on its own polar axis, through the inclined bearings.
   if(real){
    const pole=d=>[d*r*s*v[0],d*r*s*v[1],h+d*r*s*v[2]]
    g.bar(pole(-1),pole(1),.027*r,.027*r,shade,iron)
    for(const d of [-1,1])g.bar(pole(d*.958),pole(d*1.04),.073*r,.073*r,gold,iron)
   }
   if(s===1)for(let j=0;j<16;j++){
    const t=j*PI/8
    g.drum(...[0,0,h].map((x,i)=>x+r*(cos(t)*u[i]+sin(t)*v[i])),r*.054,.008,r*.115,'ffdb71',iron,6)
   }
  }
  g.jewel(0,0,h,.38*r)
 }
 // Open bell lantern on a stepped corbel. Four pairs of shafts are
 // connected across the arrises, leaving the hanging bell visible.
 const lanternTower=(corbel=true)=>shape(g=>{
  const drum=(z,l,u,h,col,mat=stone)=>g.drum(0,0,z,l,u,h,col,mat,8,PI/8)
  if(corbel){
   drum(-3.58,.51,1.94,2.76,trim)
   drum(-1.44,1.76,1.89,.26,'e1ccad')
  }else drum(-1.18,2.25,1.98,.41,'e1ccad')
  drum(-.83,1.96,1.96,2.11,C.stone,rock)
  for(const z of [-.88,.92,4.47])drum(z,2.028,2.194,.27,trim)
  drum(1.19,2.16,2.16,.129,gold,iron)
  const point=(a,r,z)=>[Math.cos(a)*r,Math.sin(a)*r,z]
  for(let i=0;i<8;i++){
   const a=(2*i+1)*PI/8,p=point(a,1.796,0)
   const [x,y]=p
   g.drum(x,y,1.26,.233,.157,2.39,trim,stone,8)
   g.band(x,y,1.28,.269,.276,trim,stone,8)
   g.drum(x,y,3.47,.152,.314,.312,trim,stone,8)
   // Use one mitred arch in the plane of this facet.
   const az=a+PI/8,r=1.796*cos(PI/8),w=1.796*sin(PI/8)
   const map=([u,v,z])=>[(r-v)*cos(az)-u*sin(az),(r-v)*sin(az)+u*cos(az),z]
   const local={loft:(l,u,...args)=>g.loft(l.map(map),u.map(map),...args),face:(p,...args)=>g.face(p.map(map),...args)}
   gothic.moulding(local,[[-w,3.64],[-w*.76,4.063],[0,4.382],[w*.76,4.063],[w,3.64]],.128,.269,.256,trim)
  }
  drum(4.307,2.031,2.033,.33,trim)
  drum(4.643,2.173,2.173,.252,shade,oak)
  // Flare the sound bow out from the waist, with two cast fillets,
  // a recessed mouth and a separate clapper under the bell.
  const profile=[[.142,3.779],[.577,3.597],[.618,3.438],[.551,3.416],
   [.6,2.968],[.743,2.563],[.884,2.396],[.934,2.37],[.954,2.309],
   [1.076,2.206],[1.074,2.119],[.925,2.125],[.592,2.52],[.263,3.373]]
  const rim=([r,h])=>ring(r,h,16,PI/16).reverse()
  for(let j=1;j<profile.length;j++)g.loft(rim(profile[j-1]),rim(profile[j]),iron,
   j>11?shade:[2,3,7,8,10].includes(j)?gold:C.metal,false)
  drum(1.863,.083,.118,2.53,shade,iron)
  drum(1.726,.072,.191,.131,gold,iron)
  drum(1.857,.191,.094,.139,C.metal,iron)
  const h=(real?5.46:7.82)*(recipe.pitch||47)/47
  const roof=t=>.098+2.485*(1-t)*(1-lift*.84*t)
  drum(4.792,2.648,2.608,.141,gold,iron)
  octagonalSpire(g,(a,t)=>point(a,roof(t),4.84+h*t),steps(9,t=>t),PI/8,.041)
  drum(h+4.833,.168,.02,1.15,gold,iron)
 })
 const crown=(type,R,H,flag,bell=-1)=>shape(g=>{
  const n=8,rot=PI/n,D=R/cos(PI/8)
  const band=(z,w,t,col,mat=stone)=>g.drum(0,0,z,w,w,t,col,mat,8,PI/8)
  band(-.42,D+.38,.45,trim)
  band(-.118,D+.48,.17,gold,iron)
  if(type==='crown'){
   for(let i=0;i<8;i++){
    const a=i*PI/4,p=(s,d,z)=>[cos(a)*d-sin(a)*s,sin(a)*d+cos(a)*s,z]
    const m=R*Math.tan(PI/8)
    g.bar(p(-m,R,.45),p(m,R,.45),.57,.86,trim)
    for(const s of [-.7,0,.7])g.bar(p((s-.21)*m,R,1.22),p((s+.21)*m,R,1.22),.65,.76,C.stone)
   }
   if(flag)g.pennant(0,0,0,1.98)
   return
  }
  const h=H,cap=.32,count=9
  const roof=t=>[cap+(D+1-cap)*(1-t)*(1-lift*.78*t),h*t]
  const point=(j,i)=>{
   const [r,z]=roof(j/count),a=rot+i*TAU/n
   return [r*cos(a),r*sin(a),z]
  }
  for(let i=0;i<n;i++){
   const foot=point(0,i),next=point(0,i+1)
   g.bar(foot,next,.4,.39,shade,oak)
   const tileW=repeats[C.tile]
   let course=0
   for(let j=0;j<count;j++){
    const a=point(j,i),b=point(j,i+1),c=point(j+1,i+1),d=point(j+1,i)
    // True trapezoid widths and slant height. Keep the tiles a
    // constant physical size as the spire narrows toward the finial.
    const uv=spireUV(n,tileW,roof(j/count)[0],roof((j+1)/count)[0],d[2]-a[2],course)
    g.face([a,b,c,d],C.tile,C.roof,uv)
    course=uv[2][1]
    g.bar(a,d,.097,.139,i%2?gold:C.metal,iron)
   }
  }
  for(const t of [.04,.41,.81]){
   const [r,z]=roof(t)
   g.drum(0,0,z-.107,r+.135,r+.107,.22,gold,iron,n,rot)
  }
  if(flag){
   for(let j=0;j<4;j++){
    if(j===bell)continue
    const a=j*PI/2+PI/8
    turret(g,cos(a)*D,sin(a)*D,-5.6,1.14,10.94+(j%2?1.04:-.72))
   }
  }
  {
   g.drum(0,0,h-.14,cap+.08,.46,.56,shade,iron)
   g.drum(0,0,h+.4,.48,.22,.71,gold,iron)
   if(flag)g.pennant(0,0,h+.94,1.71)
   else g.drum(0,0,h+.98,.181,.012,1.91,gold,iron)
  }
 })
 // Ridge along X. The soffit, verge and gables share the slate profile.
 function roof(g,L,D,H,z,ends=false,flags=false){
  const m=ends?10:5,w=D/2+.59
  const at=(s,i,x)=>[x,s*w*(1-i/m),z+H*i/m*(1-lift*.68*(1-i/m))]
  const slant=[0],unit=repeats[C.tile]
  for(let j=0;j<m;j++)slant.push(slant[j]+Math.hypot(w/m,at(1,j+1,0)[2]-at(1,j,0)[2])/unit)
  // Mitre both rakes through the crown. Separate square-ended bars
  // exposed overlapping metal on the return above short links.
  const verge=Array.from({length:2*m+1},(_,i)=>at(i<m?-1:1,m-Math.abs(m-i),0).slice(1))
  for(const x of [-L/2,L/2]){
   const rotate=p=>p.map(([y,u,z])=>[x-u,y,z])
   gothic.moulding({loft:(a,b,...args)=>g.loft(rotate(a),rotate(b),...args),
    face:(a,...args)=>g.face(rotate(a),...args)},verge,.14,.34,.28,ends?gold:shade,false,iron)
  }
  for(const s of [-1,1])for(let i=0;i<m;i++){
   const q=[at(s,i,s*L/2),at(s,i,-s*L/2),at(s,i+1,-s*L/2),at(s,i+1,s*L/2)]
   const uv=q.map(([x],j)=>[-s*x/unit,slant[i+(j>>1)]])
   g.face(q,C.tile,C.roof,uv)
   g.face(q.map(([x,y,h])=>[x,y,h-.14]).reverse(),oak,'c08f62')
   for(const e of [-1,1]){
    const x=e*L/2,a=at(s,i,x),b=at(s,i+1,x)
    if(ends){
     const f=t=>[x-e*.71,t[1],t[2]-.14]
     const base=t=>[x-e*.71,t[1],z-(recipe.type==='gate'?.149:.01)]
     let pts=[base(a),base(b),f(b),f(a)]
     if(i===0)pts[3]=[x-e*.71,a[1],z+.001]
     if(s*e>0)pts.reverse()
     g.face(pts,rock,C.stone,pts.map(([,y,z])=>[y/3.6,z/3.6]))
     g.face(pts.map(([u,v,h])=>[u-.1*e,v,h]).reverse(),oak,'b68058')
    }
   }
  }
  for(const s of [-1,1]){
   g.box(0,s*w,z-.33,L,.36,.27,shade,oak)
   g.box(0,s*w,z-.06,L,.41,.112,gold,iron)
   if(flags)g.pennant(L/2*s,0,z+H,1.7)
  }
  if(!real||custom){
   const t=L/2
   caps.run(g,[[-t,0,z+H],[t,0,z+H]],[0,1],'ridge',roofTrim,(_,s,d)=>-Math.abs(d)*(at(1,m,0)[2]-at(1,m-1,0)[2])*m/w,undefined,true,[ends,ends])
   return
  }
  g.box(0,0,z+H-.14,L+.42,.43,.44,C.metal,iron)
  const bands=Math.ceil(L/2.41)
  for(let i=0;i<bands;i++)g.box(L*((i+.5)/bands-.5),0,z+H-.161,.131,.505,.52,gold,iron)
 }
 const passage=(kind,w,entry)=>shape(g=>{
  if(kind==='wall'&&recipe.fortified)return castle.curtain(g,{C,trim,gold},w,real)
  if(kind==='wall'){
   for(const s of [-1,1]){
    g.box(0,s*1.71,.04,w,.54,1.06,C.stone,rock)
    for(const i of [-1,0,1])g.box(i*w/3,s*1.71,1.1,w/5,.54,.76)
    g.box(0,s*1.71,1.04,w,.68,.136)
    g.box(0,s*2.043,-.364,w,.34,.358,trim,stone)
    for(const i of [-1,0,1])g.bar([i*w/3,s*1.92,-.976],[i*w/3,s*2.103,-.273],.37,.421,'eedab9',stone)
   }
   return
  }
  const wing=kind==='wing',d=wing?3.35:2.24
  g.lancet(0,-d,0,w,5,wing&&!entry?.88:w/2-.34,wing&&!entry?.97:0,1.67,wing&&!entry)
  for(const s of [-1,1]){
   g.box(s*(w/2-.176),-d-.026,0,.33,.75,.66)
   g.box(s*(w/2-.112),-d,3.95,.223,.63,1.04,trim)
  }
  g.box(0,-d-.046,4.62,w,.63,.31,trim)
  if(kind==='bridge'){
   g.box(0,-d+.21,.006,w,.22,.56,trim)
   g.box(0,-d+.21,.54,w,.346,.11,C.metal,iron)
  }
 })
 const run=(type,L,base,style='plain')=>shape(g=>{
  const w=type==='wing'?6.7:type==='wall'?4:4.48
  if(type==='wall'){
   for(const s of [-1,1]){
    g.box(0,s*1.75,-5,L,.5,4.71,C.stone,rock)
    g.box(0,s*1.84,-5.19,L,.595,.91,trim)
    if(recipe.fortified){
     g.box(0,s*1.837,-4.28,L,.797,.246,trim)
     const count=Math.max(1,Math.round(L/7))
     for(let i=0;i<count;i++){
      const x=L*((i+.5)/count-.5)
      g.box(x,s*1.914,-4.06,.92,.631,2.59,C.stone,rock)
      g.box(x,s*1.943,-1.51,1.086,.736,.286,trim)
     }
    }else g.box(0,s*1.83,-.72,L,.681,.38,trim)
   }
  }
  g.box(0,0,-.32,L,w,.32,'fff0df','Flags')
  const arcades=require('./arcades.cjs')
  if(style!=='plain')arcades.bands(g,{trim,gold,C},L,type==='bridge')
  if(style==='viaduct')arcades.undercroft(g,{trim,gold,C},L,base,arcades.rhythm(L,style).arches)
  else if(type==='bridge'){
   // Parabolic intrados across the full span. Leave the carriageway open.
   const rise=Math.min(base-3.34,L*.21),h=t=>-.73-rise*(2*t-1)**2
   for(const s of [-1,1]){
    const p=(i,z=0)=>[L*(i/20-.5),h(i/20)+z]
    for(let i=0;i<20;i++){
     const a=p(i,.05),b=p(i+1,.05)
     g.wall([a,b,[b[0],-.32],[a[0],-.32]],s*1.74-.26,.52)
     g.prism([p(i,-.32),p(i+1,-.32),b,a],s*1.74-.35,.7,i%3?trim:'e7d2b4')
    }
   }
   g.jewel(0,0,-1.18,.62)
   g.band(0,0,-.77,.07,.54,gold,iron)
  }
  if(type==='wing'){
   for(const s of [-1,1])for(const e of [-1,1])g.box(e*(L/2-.23),s*2.56,0,.46,1.56,4.87,C.stone,rock)
  }
 })
 const runRoof=(type,L)=>shape(g=>{
  const wing=type==='wing'
  roof(g,L,wing?6.7:4.48,wing?4.79:2.28,0,true)
  if(wing&&L>10)for(const s of [-1,1]){
   const n=Math.floor((L-4)/5)
   for(let i=0;i<n;i++){
    const x=L*((i+.5)/n-.5),y=2.69*s
    g.box(x,y,.25,1.74,1.1,1.54,trim)
    g.box(x,y+s*.562,.56,.81,.056,.943,real?'465269':'ffba64',real?iron:'Honey')
    g.box(x,y+s*.61,.56,.111,.053,.961,shade,iron)
    // Timber cheek posts, a stepped sill and a hipped tiled bonnet.
    g.box(x,y+s*.56,.438,1.39,.36,.143,trim,stone)
    for(const side of [-1,1]){
     g.box(x+side*.48,y+s*.594,.58,.153,.21,1.041,shade,oak)
     g.box(x+side*.48,y+s*.594,1.427,.191,.249,.111,gold,iron)
    }
    g.box(x,y+s*.58,1.556,1.69,.292,.202,shade,oak)
    g.drum(x,y,1.74,1.44,.049,1.98,C.roof,C.tile,4,PI/4)
    g.drum(x,y,1.647,1.402,1.504,.135,shade,oak,4,PI/4)
    g.drum(x,y,1.758,1.508,1.453,.077,gold,iron,4,PI/4)
    g.band(x,y,3.57,.054,.48,gold,iron,6)
   }
  }
 })
 function rose(g,y,z,r,half){
  const p=(i,r,d=0)=>[r*cos(i*TAU/32),y+d,z+r*sin(i*TAU/32)]
  for(let i=0;i<32;i++){
   const outer=j=>{
    const a=j*PI/16
    return p(j,half/Math.max(Math.abs(cos(a)),Math.abs(sin(a))))
   }
   const a=[p(i,r),outer(i),outer(i+1),p(i+1,r)]
   // A continuous reveal, without the radial end plates of 32 wedges.
   const back=a.map(([x,v,h])=>[x,v+.78,h])
   g.face(a,rock,C.stone)
   g.face([a[0],a[3],back[3],back[0]],rock,C.stone)
   g.face(back.reverse(),rock,C.stone)
   const q=[[0,y+.35,z],p(i,r,.35),p(i+1,r,.35)]
   const m=localGlass()||recipe.glazing
   require('./glass.cjs').paneFace(g,q,real&&m==='amber'?'clear':m,i%4<2)
   if(i%2===0)gothic.moulding(g,[p(i,r*.21),p(i,r)].map(([x,,h])=>[x,h]),y+.472,.122,.292,shade,false,iron)
  }
  // Mitre the star as a single strip, standing proud of the radial bars.
  gothic.moulding(g,Array.from({length:32},(_,i)=>{
   const [x,,h]=p(i,i%2?r*.8:r*.48)
   return [x,h]
  }),y+.502,.11,.378,gold,true,iron)
  for(const [a,b,c,d] of [[1.051,.061,trim,stone],[.98,.032,gold,iron],[.814,.021,shade,iron],[.255,.041,gold,iron]])
   g.hoop([0,y+.12,z],r*a,r*b,[1,0,0],[0,0,1],c,d,32)
  // Foiled petal lights sit in front of the leadwork of the rose.
  for(let j=0;j<8;j++){
   const [x,,h]=p(j*4+1,r*.61)
   gothic.foil(g,x,y+.013,h,r*.206,trim)
  }
  if(recipe.portal==='carved'){
   for(let j=0;j<8;j++){
    const path=[p(j*4,r*.29),p(j*4,r*.81),p(j*4+2,r*.966),p(j*4+4,r*.81)]
    gothic.moulding(g,path.map(([x,,h])=>[x,h]),y-.04,.091,.128,gold,false,iron)
   }
   g.hoop([0,y-.116,z],r*.32,r*.035,[1,0,0],[0,0,1],trim,stone,32)
  }
  g.star(0,y-.2,z,r*.31)
 }
 const facade=(width=24,h=16.6,carved=false,front=null,linked=false,returns=[],flanks=null)=>shape(g=>{
  if(front)return require('./hall-front.cjs').facade(g,{C,trim,gold,real,lantern,lift},width,h,front,linked,localGlass()||recipe.glazing,flanks)
  // Seat the rose above the entrance, keeping the arch human-scaled
  // and the surrounding stone in courses, even in a lower hall.
  const half=Math.min(5,(h-6.6)/2)
  g.lancet(0,0,0,10,6.6,2.34,0,2.41,false,true)
  rose(g,0,h-half,half*.774,half)
  if(half<5)for(const s of [-1,1]){
   const l=s>0?half:-5,r=s>0?5:-half
   g.wall([[l,6.6],[r,6.6],[r,h],[l,h]],0,.78)
  }
  for(const s of [-1,1]){
   const w=width/2-5
   if(w>=4){
    const top=flanks?Math.min(h,flanks[s>0?1:0]+.25):h
    g.lancet(s*(5+w/2),0,0,w,top,Math.min(w*.235,1.62),2.85,Math.min(3.86,top-4.45),true,true)
    if(top<h)g.wall(s===1?[[5,top],[5+w,top],[5+w,h],[5,h]]:[[-5-w,top],[-5,top],[-5,h],[-5-w,h]],0,.78)
    if(w>=6)g.banner(s*6.23,-.47,h-2.5,1.54,h*.414)
   }else g.box(s*(5+w/2),.39,0,w,.78,h,C.stone,rock)
   for(const x of w>=4?[5,width/2-.53]:[5]){
    g.box(s*x,.06,-.19,1.14,1.56,h+.56)
    g.box(s*x,-.41,-.18,1.54,1.66,2.03)
    if(carved){
     if(x===5)require('./fronts.cjs').pinnacle(g,{C,trim,gold},s*x,-.49,h+.63,.978,4.51)
    }else turret(g,s*x,0,h-2.29,1.11,8.94)
   }
  }
  if(carved)require('./fronts.cjs').westwork(g,{C,trim,gold},width,h)
  processionalPorch(g,width,h)
 },returns)
 function processionalPorch(g,width,h){
  const eave=4.95,rise=1.84+Math.min(.93,(h-11.5)*.21),span=4.36
  const front=-2.48,crest=eave+rise,unit=repeats[C.tile],n=12
  const slope=t=>eave+rise*t*(1-lift*.54*(1-t))
  const slant=[0]
  for(let i=1;i<=n;i++)slant.push(slant[i-1]+Math.hypot(span/n,slope(i/n)-slope((i-1)/n)))
  // A solid threshold spans the joint between the paving and floorboards.
  g.box(0,-.74,-.156,5.86,2.93,.18,'e2d0b1')
  g.box(0,-2.13,-.175,6.34,.61,.157,trim)
  for(const s of [-1,1]){
   const x=s*3.74,w=width/2-2.412
   g.box(s*(2.412+w/2),.14,-.219,w,.916,.657,trim)
   g.box(s*(2.412+w/2),.09,.438,w+.06,1.06,.15,'f8e6c7')
   // Stepped springers, capitals and mouldings return into the jamb.
   g.drum(x,-1.53,.12,.474,.361,4.19,trim,stone,8)
   for(const [z,r,t,b] of [[-.18,.741,.741,.73],[.54,.74,.51,.257],[.81,.568,.568,.145],
    [3.76,.453,.453,.124],[3.88,.421,.717,.39],[4.26,.744,.744,.237]])
    g.drum(x,-1.53,z,r,t,b,trim,stone,8)
   for(const z of [.926,3.729,4.23])g.band(x,-1.53,z,z>4?.742:.524,.09,gold,iron,8)
   g.box(x,-1.13,4.441,1.026,2.47,.396,'bc8253',oak)
   g.bar([x,-1.53,2.39],[x,-2.24,2.39],.134,.18,shade,iron)
   lantern(g,x,-2.227,2.46,.365)
   // The pitch is sampled once for the slate, underside, oak rake
   // and its inlaid line. Use distance along the curve for the courses.
   const at=(t,y,d=0)=>[s*span*(1-t),y,slope(t)+d]
   for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n
    const edge=t=>[at(t,front),at(t,.082)]
    const q=[...edge(a),...edge(b).reverse()]
    const uv=q.map(([,y],j)=>[s*y/unit,slant[i+(j>>1)]/unit])
    if(s<0){q.reverse();uv.reverse()}
    g.face(q,C.tile,C.roof,uv)
    g.face(q.map(([x,y,z])=>[x,y,z-.187]).reverse(),oak,'a56a48')
   }
   const mould=(y,z,d,k,mat,col)=>sweep(g,steps(n,t=>{
    const ring=section(d,k).map(([u,v])=>at(t,y+u,z+v))
    return s>0?ring.reverse():ring
   }),col,mat)
   mould(front+.088,-.224,.234,.259,real?stone:oak,real?trim:'c58956')
   mould(front-.135,-.1,.041,.044,iron,gold)
   g.box(4.28*s,-1.18,4.65,.295,2.65,.318,'945d43',oak)
   // A tapered fan supports the hood without obscuring the pointed arch.
   const curve=(t,j)=>[s*(.038+3.72*t),crest-.356-(rise-.03)*t*(1+(.36+lift*.2)*(1-t))-j*(.22+.35*t)]
   for(let j=0;j<10;j++){
    const a=j/10,b=(j+1)/10
    const q=[curve(a,1),curve(b,1),curve(b,0),curve(a,0)]
    g.prism(s>0?q:q.reverse(),front+.26,.475,trim)
   }
   for(const p of [1.23,2.6,3.71]){
    const z=slope(1-p/span)-.243
    g.bar([s*p,front,z],[s*p,front-.195,z],.113,.113,gold,iron)
   }
  }
  const pitch=(crest-slope(1-1/n))*n/span
  caps.run(g,[[0,front-.107,crest],[0,.027,crest]],[1,0],'ridge',roofTrim,(_,i,d)=>-Math.abs(d)*pitch,undefined,true,[true,false])
  g.hoop([0,front-.17,crest-.46],.498,.08,[1,0,0],[0,0,1],gold,iron,16)
  g.star(0,front-.249,crest-.46,.682)
  for(const z of [6.415,h-.56])g.box(0,-.046,z,10,.64,.173,'ffeabb')
  g.box(0,.146,h-.36,width,1.22,.37)
 }
 // Keep the plinth and cap courses at human scale. Move the springing,
 // outer pinnacle and arch with the height of the aisle.
 const rib=(H=16.6,order=null)=>shape(g=>{
  if(order)return require('./hall-front.cjs').flyer(g,{C,trim,gold,real},H,order)
  const foot=.431*H,head=.744*H
  g.box(0,0,-.135,1.1,1.62,H+.206)
  g.box(0,-2.29,-.18,1.276,1.26,foot+.46)
  for(const [y,w,d] of [[0,1.57,2.29],[-2.29,1.62,1.69]]){
   g.box(0,y,-.21,w,d,1.524)
   g.box(0,y,1.31,w+.06,d+.088,.205,'ebd1ad')
   g.box(0,y,1.506,w-.12,d-.121,.178,trim)
  }
  g.box(0,-2.29,foot-.216,1.547,1.467,.51)
  turret(g,0,-2.29,foot,.736,3.5+H*.05)
  // A continuous arched soffit and water table. Both ends die inside
  // the piers. Adjacent stations share an edge instead of open mitres.
  const flight=(w,z,k,mat,tint)=>{
   const rings=steps(10,t=>{
    const y=-2.41+2.15*t,h=foot-.84+(head-foot+.84)*(1-(1-t)**1.72)
    return section(w,k).map(([x,u])=>[-x,y,h+z+u])
   })
   sweep(g,rings,tint,mat)
  }
  flight(.441,0,.542,stone,trim)
  flight(.518,.521,.095,iron,C.metal)
  for(const z of [head-.47,H-.62])g.box(0,0,z,1.32,1.86,.43,'e9d6b7')
  turret(g,0,0,H-2.4,.85,5.81)
  if(!real){
   const scale=Math.min(1,foot/7.1)
   g.banner(0,-3.05,foot-.42,.926,3.68*scale)
   g.box(0,-2.99,foot-.323,1.332,.157,.125,gold,iron)
  }
 })
 const feast=()=>shape(g=>{
  g.box(0,0,.004,3.42,4.49,.027,C.cloth,paint)
  for(const s of [-1,1]){
   g.box(s*1.57,0,.033,.085,4.49,.017,gold,iron)
   for(const [x,w,h] of [[4.18,1.63,.94],[5.53,.44,.49],[2.86,.44,.49]]){
    g.box(x*s,0,h-.132,w,4.36,.136,'df9863',oak)
    for(const a of [-1,1])g.box(x*s,1.63*a,0,w*.69,.22,h-.12,'bd774a',oak)
   }
   for(const t of [-1,1]){
    g.band(s*4.18,t,.94,.13,.48,'fff0d6',paint,6)
    g.drum(s*4.18,t,1.42,.076,.01,.22,'ffe19f','Flame',6)
    for(const e of [-1,1])g.band(s*(4.18+.47*e),t,.94,.235,.034,'ddcb9f',iron)
   }
  }
 })
 const chandelier=(H,high,crowned=false,light='classic',anchor=H-.64)=>shape(g=>{
  const z=high?Math.min(8.04,anchor-1.06):Math.min(8.12,H*.52),hub=Math.min(z+2.846,anchor-.27)
  // A wheel of metal with a raised bead on each edge. Suspend both
  // the wheel and its pendant from the same hub under the tie beam.
  // Sweep the inner and outer beads as one continuous section.
  const profile=[[.089,-.174],[.113,-.143],[.113,-.107],[.087,-.08],[.087,.08],[.113,.107],[.113,.143],[.089,.174]]
  const rim=profile.concat(profile.slice().reverse().map(([r,h])=>[-r,h]))
  const loops=rim.map(([r,h])=>ring(1.86+r,z+h,72))
  for(const [i,loop] of loops.entries())
   g.loft(loop,loops[(i+1)%loops.length],iron,i===3||i===11?shade:gold,false)
  for(let i=0;i<12;i++){
   const a=i*PI/6,x=1.86*cos(a),y=1.86*sin(a)
   g.drum(x,y,z-.247,.072,.143,.462,shade,iron,8,a)
   g.drum(x,y,z+.211,.137,.19,.085,gold,iron,8,a)
   g.band(x,y,z+.293,.074,.37,'ffedbf',paint,8)
   g.drum(x,y,z+.658,.06,.009,.179,'ffb55a','Flame',6)
   if(i%3===0)g.bar([x*.989,y*.989,z],[0,0,hub],.061,.061,shade,iron)
  }
  g.band(0,0,z+.07,.052,anchor-z-.07,shade,iron,12)
  g.drum(0,0,hub-.315,.136,.268,.286,gold,iron,8)
  g.drum(0,0,anchor-.305,.096,.208,.326,gold,iron,12)
  g.drum(0,0,z-.018,.16,.077,.198,gold,iron,8)
  if(crowned){
   // Repeat the gate lantern under the wheel. Seat its finial inside
   // the hub, leaving the low-profile version clear of a raised dais.
   const r=high?.195:.417,b=z-2.522*r
   lantern(g,0,0,b,r)
   g.drum(0,0,b-.309*r,.218*r,.708*r,.32*r,gold,iron,8)
   g.drum(0,0,b-.504*r,.037*r,.248*r,.201*r,shade,iron,8)
   for(let j=0;j<12;j++){
    const a=PI*(j+.5)/6,c=cos(a),s=sin(a)
    const map=(u,v,h)=>[c*(1.86+v)-s*u,s*(1.86+v)+c*u,z+h]
    const drop=v=>[[0,high?-.319:-.535],[.193,-.25],[.191,-.159],[-.191,-.159],[-.193,-.25]].map(([u,h])=>map(u,v,h))
    g.loft(drop(-.059),drop(.037),iron,shade)
    const edge=drop(.038),tip=map(0,.132,-.243)
    for(let i=0;i<5;i++)g.face([edge[i],edge[(i+1)%5],tip],iron,i%2?gold:'ffc977')
   }
  }else if(light==='candles'){
   g.drum(0,0,z-.29,.039,.183,.287,gold,iron,12)
   for(let i=0;i<6;i++){
    const a=i*PI/3
    g.bar([0,0,z+.08],[1.82*cos(a),1.82*sin(a),z],.064,.067,shade,iron)
   }
  }else g.jewel(0,0,z-(high?.205:.484),high?.31:.596,light==='crystal')
 })
 const dais=()=>shape(g=>{
  g.band(0,0,0,2.73,.25)
  g.band(0,0,.25,2.29,.24)
  g.drum(0,0,.49,1.21,.66,1.33,shade,iron)
  g.band(0,0,1.81,.99,.19,gold,iron)
  armillary(g,4.39,2.47)
 })
 const gateDrum=r=>shape(g=>castle.twin(g,{C,trim,gold},r,real,battlements,lantern))
 const gateWall=(end,up,door,width=12,H=5,carved=false,returns,blindHead=false,abut=false)=>shape(g=>{
  if(blindHead){
   // The porch roof and solid drums back onto the upper room. Retain
   // side and court lights, with no glass looking into a stone backing.
   g.wall([[-width/2,0],[width/2,0],[width/2,H],[-width/2,H]],0,.44)
  }else if(abut&&!door){
   // A crossing roof climbs the middle of this wall. Reserve its
   // widest eave and leave the outer bays lit on both flanks.
   const half=width/2,n=Math.max(1,Math.round((half-4)/3.6)),w=(half-4)/n
   g.wall([[-4,0],[4,0],[4,H],[-4,H]],0,.44)
   for(const s of [-1,1])for(let i=0;i<n;i++)
    g.lancet(s*(4+w*(i+.5)),0,0,w,H,Math.min(.71,w*.239),1.117,H*.26,true)
  }else if(end&&!up){
   g.lancet(0,0,0,width,H,2.52,0,Math.min(1.92,H*.388),false,true)
   if(!carved)for(const s of [-1,1]){
    g.banner(s*3.91,-.35,H-.07,1.38,H-1.26)
    g.box(s*2.964,-.355,1.503,.309,.74,.228,shade,iron)
    lantern(g,s*2.964,-.739,1.725,.362)
   }
   if(!carved)g.star(0,-.42,H-.48,.568)
  }else if(door)g.lancet(0,0,0,width,H,1.56,0,H*.308)
  else if(recipe.fortified){
   const style=recipe.towerWindows,small=style==='slit'||real&&style==='auto'
   // Count lights within the recess. The tower flanks occupy the
   // remainder of the upper facade even on a 24 m gatehouse.
   const reach=end?Math.min(width,9):width
   const count=style==='great'?Math.max(2,Math.round(reach/4)):end?3:2
   const step=reach/count
   if(reach<width)for(const s of [-1,1]){
    const x=s*(width+reach)/4,w=(width-reach)/4
    g.wall([[x-w,0],[x+w,0],[x+w,H],[x-w,H]],0,.44)
   }
   const radius=style==='great'?1.026:small?.231:.51
   for(let i=0;i<count;i++)g.lancet(step*(i+.5)-reach/2,0,0,step,H,radius,small?1.38:1.043,small?.826:H*.249,true)
   if(end)g.box(0,-.19,(small?1.38:1.043)-.311,reach-.12,.584,.215,trim)
  }else{
   const count=Math.max(2,Math.round(width/4)),step=width/count
   for(let i=0;i<count;i++)g.lancet(step*(i+.5)-width/2,0,0,step,H,.76,1.08,H*.278,true)
  }
  g.box(0,.054,H-.319,width,.86,.318)
 },returns)
 const gateTop=(R=6,D=6,flanked=false,lantern=false)=>shape(g=>{
  g.box(0,0,-.29,R*2+.81,D*2+.81,.34)
  if(recipe.fortified&&flanked){
   castle.crest(g,{C,trim},R,D)
   return
  }
  if(recipe.fortified){
   for(const s of [-1,1])for(const k of [0,1]){
    const half=k?R:D,count=Math.round(2*half/2.38)
    const part=(x,z,w,d,h,col,mat)=>k?g.box(x,D*s,z,w,d,h,col,mat):g.box(R*s,x,z,d,w,h,col,mat)
    part(0,0,2*half+.3,.76,1.13,C.stone,rock)
    part(0,1.07,2*half+.5,.87,.198,trim,stone)
    for(let j=0;j<count;j++){
     const x=half*((j+.5)*2/count-1)
     part(x,1.24,1.16,.82,.92,C.stone,rock)
     part(x,2.12,1.28,.93,.153,trim,stone)
    }
   }
   for(const s of [-1,1])g.pennant(s*(R-1.09),-D-.27,1.81,1.87)
   g.box(0,-D-.11,-.56,R*2-.14,1.16,.57,trim,stone)
   if(!real){
    g.hoop([0,-D-.802,.08],1.21,.098,[1,0,0],[0,0,1],gold,iron,16)
    g.star(0,-D-.88,.08,1.52)
   }
   return
  }
  const rise=D*.85*(recipe.pitch||47)/47
  roof(g,2*R+.26,D*2-1.3,rise,.17,true,!lantern)
  if(lantern){
   require('./gate-front.cjs').rear(g,{C,trim,gold},R,D,rise)
   return
  }
  const foot=Math.max(-8.65,-recipe.storeyHeight*recipe.floors+.55)
  for(const s of [-1,1])for(const t of [-1,1]){
   if(flanked&&t<0)continue
   const x=s*(R-.42),y=t*(D-.42)
   turret(g,x,y,foot,1.53,6.82-foot)
   g.pennant(x,y,7.27,.91)
  }
 })
 const island=(w,d,entrance)=>shape(g=>{
  const points=[[-w,-d],[w,-d],[w,d],[-w,d]]
  g.face(points.map(p=>[...p,-.086]),'Setts',recipe.palette==='ivory'?'fff8e7':'c1b494',points.map(([x,y])=>[x/4,y/4]))
  // Basalt ledges share their top rim with the paved court.
  for(let i=0;i<4;i++){
   const a=points[i],b=points[(i+1)%4],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/6)
   const p=(j,t,k)=>[...a.map((x,l)=>(x+(b[l]-x)*j/n)*(1+k/w)),t]
   for(let j=0;j<n;j++){
    const q=(v,s,h)=>[p(j,v,0),p(j+1,v,0),p(j+1,v,s),p(j,v,s)].reverse()
    const [px,py]=p(j+.5,0,-.12)
    const len=Math.hypot(b[0]-a[0],b[1]-a[1])/n
    if(i!==0||entrance==null||Math.abs(px-entrance)>4+len/2){
     g.box(px,py,-.19,i%2?.54:len,i%2?len:.54,.84)
     g.box(px,py,.65,i%2?.73:len,i%2?len:.73,.145,'ebd9bf')
     const [x,y]=p(j,0,-.12)
     g.box(x,y,-.14,.91,.91,1.25)
     if(j%3===0)g.drum(x,y,1.11,.716,.025,1.32,C.roof,C.tile,4,PI/4)
    }
    g.loft(q(-24,12),q(-.091,.25),'Stone','817883')

    const rnd=v=>.5+.5*sin(v*48.731+j*924.7+i*737.83)
    for(let a=0;a<3;a++){
     const u=a*8,v=(a===0?3:4)+rnd(0)*4.1+a*1.16
     const off=a===0?2:2+8*rnd(4)+a*2
     const [x,y]=p(j,-1,off),cx=x+rnd(9+u)*5-2.5,cy=y+rnd(7+u)*5-2.5
     const z=-2.51+1.63*rnd(u+4)-a*(3.5+4*rnd(u+6))
     const rim=(r,h,b)=>circle(7,(theta,t)=>[cx+cos(theta+.47*j)*r*(.84+.36*rnd(t+7)),cy+sin(theta+.47*j)*r,h+b*rnd(u+t+13)])
     const mid=rim(v*.84,z-4,4.68)
     const top=rim(v*.6,z,.84)
     g.loft(rim(v+2,-25,0),mid,stone,['978c91','7a7880','656574'][a],false)
     g.loft(mid,top,stone,['b9ac9c','90898a','998e87'][a],false)
     const turf=(a<2&&rnd(8+u)>.17)
     g.face(top,turf?'Earth':stone,turf?'9cbc67':'b6aca7')
     if(recipe.gardens&&turf&&j%3!==1&&(i!==0||entrance==null||Math.abs(cx-entrance)>8)){
      for(let k=0;k<3;k++){
       const h=(.27+.7*rnd(k+u+3))*(a===0?1:.78)
       const x=cx+2.1*sin(k*2),y=cy+1.86*cos(k*2)
       fir(g,x,y,z-.31,h,j+k,5)
      }
     }
     // Broken talus at the foot. Successive rings slope away from
     // the court, so there is no unbroken vertical plinth at the water.
     for(let k=0;k<3;k++){
      const dx=3.9*sin(2*k+u+j),dy=4.2*cos(2*k+u+j)
      const r=v*(.28+.35*rnd(u+2*k)),h=z-4*rnd(3*k)
      const shelf=(R,H)=>circle(6,(th,i)=>[cx+dx+R*cos(th+.37*j),cy+dy+R*sin(th+.37*j),H+R*rnd(i)*.51])
      g.loft(shelf(r*1.31,-23),shelf(r,h-4.2),stone,'878089',false)
      g.loft(shelf(r,h-4.2),shelf(.54*r,h-1.26),stone,k%2?'978c88':'b6aca1')
     }
    }
   }
  }
 })
 const path=(L)=>shape(g=>{
  g.face([[-3,-L/2,-.06],[3,-L/2,-.06],[3,L/2,-.06],[-3,L/2,-.06]],'Flags','fff2cd',[[0,0],[2,0],[2,L/3],[0,L/3]])
  for(const s of [-1,1])g.box(s*3.12,0,-.09,.24,L,.04,'ffe4b2')
 })
 const beacon=()=>shape(g=>{
  g.band(0,0,-.14,.73,.47,trim,stone,8)
  g.drum(0,0,.33,.526,.251,1.86,shade,stone,8)
  g.band(0,0,2.19,.481,.23,gold,iron,8)
  lantern(g,0,0,2.41,.67)
  g.band(0,0,4,.079,1.26,gold,iron,6)
  for(const s of [-1,1]){
   g.bar([0,0,4.78],[1.54*s,0,4.78],.085,.085,gold,iron)
   g.banner(.92*s,0,4.78,.93,2.47)
  }
 })
 const causeway=(spans=4,apron=0)=>shape(g=>{
  const L=spans*11
  // One full-depth masonry arch between every pair of viaduct piers.
  for(let j=0;j<spans;j++){
   const arch=i=>[-11*(j+.5)+5.5*sin(i*PI/16),-8.4+6.6*cos(i*PI/16)]
   const p=(i,e,z=0)=>{
    const [y,h]=arch(i)
    return [e,y,h+z]
   }
   for(let i=-8;i<8;i++){
    const q=(k,x)=>[x,arch(k)[0],-.79]
    g.loft([p(i,-3.84),p(i+1,-3.84),q(i+1,-3.84),q(i,-3.84)],
     [p(i,3.84),p(i+1,3.84),q(i+1,3.84),q(i,3.84)],rock,C.stone)
    for(const s of [-1,1]){
     const rim=x=>[p(i,x,-.27),p(i+1,x,-.27),p(i+1,x,.48),p(i,x,.48)]
     g.loft(rim(s*3.89-.178),rim(s*3.89+.178),stone,i%3?trim:'f2dbb2')
    }
   }
  }
  for(let j=0;j<=spans;j++)g.box(0,-L*j/spans,-23.8,7.3,1.87,16.68,trim,rock)
  const processional=recipe.approachStyle==='processional'
  if(processional){
   const {parapet,paving}=require('./procession.cjs')
   g.box(0,(apron-L)/2,-.81,8,L+apron,.781,'c8a687')
   parapet(g,{C,trim,gold},spans,lantern)
   if(apron>0)paving(g,0,apron,gold)
  }else g.box(0,-L/2,-.81,8,L,.788,'f1e1d3','Flags')
  if(!processional)for(const s of [-1,1]){
   g.box(3.64*s,-L/2,-1.46,.67,L,2.36)
   g.box(3.64*s,-L/2,.86,.84,L,.19,'eed3ae')
   for(let j=0;j<spans;j++){
    const y=-11*(j+.5)
    g.box(3.65*s,y,-.95,.87,11,.17,trim)
    for(let k=-4;k<=4;k++){
     const v=y+1.09*k
     g.box(3.991*s,v,.034,.079,.734,.59,C.edge,stone)
     g.drum(4.05*s,v,-.011,.11,.095,.763,trim,stone,8)
     g.box(4.04*s,v,.667,.141,.836,.112,gold,iron)
    }
   }
   for(let i=0;i<=spans;i++){
    const x=3.62*s,y=-i*L/spans
    g.band(x,y,-24,1.213,25.43,C.stone,rock,8)
    g.band(x,y,1.42,1.26,.27)
    g.drum(x,y,1.68,.87,.5,.84,shade,iron,8)
    lantern(g,x,y,2.51,.57)
    for(const h of [-9,-5.3,-2.1])g.drum(x,y,h,1.29,1.45,.42,trim,stone,8)
   }
  }
  if(!real)for(const s of [-1,1])for(let i=1;i<spans;i++){
     const y=-11*i
     const cloth=[[0,-7.1],[-1.16,-5.54],[-1.16,.34],[1.16,.34],[1.16,-5.54]]
     const points=cloth.map(([u,h])=>[s*4.89,y+u,h])
     g.face(s>0?points.slice().reverse():points,paint,C.cloth)
     for(let k=0;k<5;k++)g.bar(points[k],points[(k+1)%5],.114,.114,gold,iron)
     g.bar([s*4.92,y,-4.57],[s*4.92,y,-.46],.1,.154,gold,iron)
     for(const d of [-1,1])for(const h of [-1.36,-3.64])
      g.bar([s*4.92,y,h],[s*4.92,y+d*.81,-2.5],.14,.131,gold,iron)
  }
 })
 // Layered, overlapping sprays. Each branch folds down around its
 // midrib. Adjacent trees share the mesh but vary in lean and tier spacing.
 function fir(g,x,y,z,s,seed,n){
  const noise=i=>.5+.5*sin(i*23.917+seed*11)
  g.band(x,y,z,.162*s,3.62*s,'664531',oak,6)
  const shades=real?['102f32','193e3b','214739','345640','47684a','68835c']:['0b2841','123c44','185145','246441','497945','78934f']
  for(let j=0;j<n;j++){
   const t=j/n,r=(1.81+.36*noise(j))*(1-.85*t)*s,h=z+s*(.99+j*1.04)
   const a=j*2.39+seed,lean=t*s*.35*sin(seed*3.33)
   const q=(k,f,v)=>[x+lean+cos(k*PI/5+a)*r*f,y+sin(k*PI/5+a)*r*f,h+s*v]
   const apex=q(0,0,2.23)
   for(let i=0;i<10;i++){
    const u=i+j*17,b=q(i+.5,.83+.36*noise(u),-.48+.68*noise(u+3))
    const a=q(i,.53+.14*noise(u+9),.24+.39*noise(u+1))
    const c=q((i+1)%10,.53+.14*noise(j*17+(i+1)%10+9),.24+.39*noise(j*17+(i+1)%10+1))
    const col=Math.min(5,Math.floor(3.36*t+noise(u+7)*1.7))
    g.face([a,b,apex],paint,shades[col])
    g.face([b,c,apex],paint,shades[col+1])
    // A shadowed return keeps the lower boughs solid at eye height.
    if(j<2){
     const p=q(i,0,.35)
     g.face([a,p,b],paint,shades[0]);g.face([c,b,p],paint,shades[1])
    }
   }
  }
 }
 const garden=(k,low=false)=>shape(g=>{
  g.band(0,0,-.16,2.73,.45,trim,stone,10)
  g.band(0,0,.244,2.76,.134,'c8b78d',stone,10)
  g.band(0,0,.37,2.54,.074,'a2ba72','Earth',10)
  if(low){
   g.drum(0,0,.438,1.86,1.61,.35,'38552d',paint,10)
   g.drum(0,0,.788,1.61,1.28,.177,'658244',paint,10)
   for(let j=0;j<9;j++){
    const x=1.16*sin(j*TAU/9),y=1.16*cos(j*TAU/9)
    g.drum(x,y,.911,.323,.167,.236,'789249',paint,6)
    g.drum(x,y,1.067,.217,.127,.151,['b94a5c','ffca48','e4b8ec'][k],paint,6)
   }
   fir(g,0,0,.847,.34+k*.061,k,4)
  }else{
   fir(g,-.48,.14,.425,.86+k*.228,k+4,7)
   fir(g,1.12,.98,.43,.456+k*.081,k+5,6)
   fir(g,-1.31,-.93,.43,.47,k-7,5)
  }
  for(let i=0;i<15;i++){
   const x=2.12*sin(i*TAU/15),y=2.12*cos(i*TAU/15),h=.39+.42*cos(i*2)**2
   g.drum(x,y,.43,.44,.166,h,i%2?'416337':'697c3d',paint,5)
   if(!real&&i%3===0)g.drum(x,y,.41+h,.134,.061,.17,i%2?'e5ae48':'ca5543',paint,5)
  }
 })
 return {shape,C,trim,gold,roofTrim,lantern,armillary,lanternTower,keepWall,keepCap,bartizan,drumBay,drumCap,watch,zenith,dial,swallow,beacon,path,towerWall,crown,gateWall,gateTop,gateDrum,passage,run,runRoof,facade,rib,feast,chandelier,dais,island,causeway,garden,
  slab:(w,d)=>shape(g=>{g.box(0,0,-.31,w,d,.31,'ffeacc','Flags')}),
  standard:()=>shape(g=>g.banner(0,-.284,0,2.61,6.53))}
}
module.exports={kit,palettes}
