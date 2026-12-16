// Components for a cloister or a raised crossing. In local coordinates the
// deck is z=0 and the centre of the walk runs along X. The same placement
// mirrored by a half turn dresses the far side without reversing winding.
const {moulding,pointed,foil}=require('./gothic.cjs')
const {rail}=require('./procession.cjs')
const {repeats}=require('./campus-uv.cjs')

// An odd count keeps a full arch over the central avenue. Align the upper
// columns with the lower capitals even when moving the buildings apart.
function rhythm(length,style){
 const arches=style==='viaduct'?1+2*Math.floor((length+6)/24):0
 const bays=arches>1?arches*Math.ceil(length/arches/6.5):Math.max(1,Math.round(length/5))
 return {arches,bays}
}

// Find a walkable eye-level view of the main arch. Trace from the
// opening out to the court, stopping at walls, planting or the site edge.
function courtView({at:[x,y],k,L,floor},can){
 const distance=Math.min(56,Math.max(12,L*.81,floor*5+6))
 let best=5,view
 for(const side of [-1,1])for(const skew of [.36,-.36,0]){
  const yaw=(k?Math.PI/2:0)+(side===1?Math.PI:0)+skew
  const dx=Math.sin(yaw),dy=Math.cos(yaw)
  for(let t=.25;t<=distance;t+=.25){
   const a=x-dx*t,b=y-dy*t
   if(!can(a,b,0))break
   if(t<=best)continue
   best=t
   view={x:a,y:b,f:0,yaw,pitch:Math.atan2(1.68+floor*2.8,t)}
  }
  if(best>=distance-.25)return view
 }
 return view
}

function gallery(g,K,w){
 const {trim,gold}=K,r=w/2-.51,y=-2.24
 const rise=1.67,spring=4.42-rise
 g.lancet(0,y,0,w,5,r,0,rise)
 const curve=pointed(0,spring,r,rise,12)
 const path=offset=>Array.from({length:13},(_,i)=>curve(i,offset))
 moulding(g,path(.119),y-.164,.062,.073,gold,false,'Metal')
 // Inboard roll and a row of recessed foils in the spandrels.
 moulding(g,path(.086),y+.588,.092,.091,trim)
 for(const side of [-1,1]){
  const x=side*(r+.104)
  g.drum(x,y+.521,.22,.076,.069,2.42,trim,'Stone',8)
  g.band(x,y+.521,0,.104,.264,trim,'Stone',8)
  g.band(x,y+.521,2.53,.11,.081,gold,'Metal',8)
  g.drum(x,y+.521,2.607,.093,.131,.119,trim,'Stone',8)
  foil(g,side*(r+.023),y+.006,4.227,.319,trim)
  g.star(side*(r+.023),y-.061,4.227,.133)
 }
}

// Continuous string courses return slightly into the abutments. Their
// exposed ends never share a plane with the arch panel or the roof edge.
function bands(g,{trim,gold,C},length,raised){
 for(const s of [-1,1]){
  g.box(0,s*2.33,4.756,length+.088,.768,.217,trim)
  g.box(0,s*2.407,4.687,length+.055,.579,.069,gold,'Metal')
  g.box(0,s*2.296,-.307,length+.066,.609,.314,trim)
  if(raised){
   g.box(0,s*2.263,-.474,length+.112,.711,.119,trim)
   g.box(0,s*2.324,-.355,length+.086,.68,.048,C.metal,'Metal')
  }
 }
}

// Rails are separate instances. Differently phased masonry courses can
// still reuse the turned balusters across the full length of a gallery.
function balustrade(g,K,w){
 const inset=p=>p.map(([x,y,z])=>[x,y-2.017,z])
 rail({loft:(a,b,...args)=>g.loft(inset(a),inset(b),...args)},w-1.002,K.trim,K.gold,1.08)
}

// Only one clustered pier at a shared spring. The outer shaft continues
// past the cornice into a little crocketed pinnacle on the roof line.
function pier(g,K,banner,raised){
 const {trim,gold}=K,y=-2.47
 const stone=(z,w,depth,h,tint,mat)=>g.box(0,y,z,w,depth,h,tint,mat)
 stone(raised?-.408:-.132,.84,.921,raised?.827:.551)
 stone(.407,.735,.786,.113,'eed6ae')
 stone(.52,.68,.707,.053,gold,'Metal')
 stone(.573,.506,.671,2.017)
 for(const s of [-1,1]){
  g.band(s*.237,y-.259,.57,.103,1.89,trim,'Stone',8)
  g.band(s*.237,y-.259,2.341,.115,.083,gold,'Metal',8)
  g.drum(s*.237,y-.259,2.424,.105,.166,.162,trim,'Stone',8)
 }
 stone(2.58,.817,.829,.152)
 stone(2.732,.872,.885,.068,gold,'Metal')
 stone(2.8,.808,.84,.105)
 stone(2.905,.487,.693,1.793)
 if(banner)g.banner(0,-3.022,4.49,1.07,2.814)
 else {
  g.drum(0,y-.284,2.9,.175,.113,1.67,trim,'Stone',8)
  g.drum(0,y-.284,4.507,.114,.214,.194,trim,'Stone',8)
 }
 stone(4.651,.667,1.195,.218)
 const q=-2.778
 g.drum(0,q,4.858,.367,.26,.386,trim,'Stone',8)
 g.band(0,q,5.224,.297,.125,trim,'Stone',8)
 g.band(0,q,5.349,.243,.086,gold,'Metal',8)
 g.drum(0,q,5.435,.244,.045,.962,trim,'Stone',8)
 g.drum(0,q,6.29,.109,.014,.275,gold,'Metal',6)
}

// One continuous soffit through each opening, with a separate projecting
// archivolt on each face. Paired supports leave a clear longitudinal walk
// under the deck as well as the cross routes through the pointed arches.
function undercroft(g,K,L,base,count){
 const {trim,gold,C}=K,w=L/count,rad=w/2-.653
 const rise=Math.min(base-4.071,w*.504),spring=-1.18-rise,foot=-base
 const n=18
 for(let i=0;i<count;i++){
  const x=(i+.5)*w-L/2,curve=pointed(x,spring,rad,rise,n)
  // Unroll the underside by actual arc length. Projecting each strip
  // independently makes the mortar jump as the normal turns at the crown.
  let course=0
  const unit=repeats[C.rock],d=2.081
  for(let j=0;j<n;j++){
   const [a,z]=curve(j),[b,h]=curve(j+1)
   const run=Math.hypot(b-a,h-z),normal=[h-z,0,a-b]
   const web=y=>[[a,y,z],[b,y,h],[b,y,-.32],[a,y,-.32]]
   g.face(web(-d),C.rock,C.stone)
   g.face(web(d).reverse(),C.rock,C.stone)
   const soffit=[[a,-d,z],[a,d,z],[b,d,h],[b,-d,h]]
   g.face(soffit,C.rock,C.stone,soffit.map(([,y],k)=>[y/unit,(course+(k>1?run:0))/unit]),soffit.map(()=>normal))
   course+=run
   const stones=[curve(j,-.029),curve(j+1,-.029),curve(j+1,.457),curve(j,.457)]
   const face=2.325+.028*(j%2)
   for(const s of [-1,1])g.prism(stones,s<0?-face:face-.424,.424,j%3?trim:'e8d2b1')
  }
  for(const s of [-1,1]){
   const rim=(step,y,b,d,color,mat)=>moulding(g,Array.from({length:n+1},(_,j)=>curve(j,step)),s*y+d/2,b,d,color,false,mat)
   rim(.426,2.367,.13,.147,trim)
   rim(.317,2.355,.061,.079,gold,'Metal')
   // Return the outer ribs along the intrados.
   rim(-.016,1.549,.226,.244,trim)
   rim(-.122,1.549,.059,.106,gold,'Metal')
   g.prism([[x-.14,-1.38],[x+.14,-1.38],[x+.287,-.469],[x-.287,-.469]],s*2.284-.189,.378,trim)
  }
 }
 for(let i=0;i<=count;i++){
  const end=i===0||i===count,hand=i===0?1:-1
  const x=i*w-L/2,mid=end?x+hand*.3265:x,b=end?.653:1.306
  g.wall([[mid-b/2,spring],[mid+b/2,spring],[mid+b/2,-.32],[mid-b/2,-.32]],-2.081,4.162)
  // The two capitals carry a through-stone across the lower aisle.
  g.box(mid,0,spring-.228,b,2.41,.228,trim)
  g.box(mid,0,spring-.266,b*.743,2.27,.043,gold,'Metal')
  for(const s of [-1,1]){
   const dx=end?x+hand*.461:x,y=s*1.709
   const seat=(z,w,d,h,col,mat)=>g.box(dx,y,z,end?w*.48:w,d,h,col,mat)
   seat(foot-.154,1.88,1.685,.773,trim)
   seat(foot+.619,1.696,1.489,.211,'e3cfb1')
   seat(foot+.83,1.566,1.371,.125,trim)
   seat(foot+.955,1.306,1.147,spring-foot-1.525,C.stone,C.rock)
   // Tall piers pick up the string courses of the neighbouring towers.
   const tiers=Math.max(1,Math.round((spring-foot-1.525)/4.5))
   for(let j=1;j<tiers;j++){
    const z=foot+.955+j*(spring-foot-1.525)/tiers
    seat(z-.164,1.63,1.39,.252,trim)
    seat(z+.088,1.537,1.341,.076,gold,'Metal')
   }
   for(const j of end?[hand]:[-1,1]){
    const u=x+j*.514
    g.band(u,y,foot+.943,.272,spring-foot-1.47,trim,'Stone',8)
    g.drum(u,y,spring-.779,.273,.362,.211,trim,'Stone',8)
   }
   seat(spring-.57,1.577,1.342,.195,trim)
   seat(spring-.375,1.758,1.51,.107,gold,'Metal')
   seat(spring-.268,1.895,1.688,.268,trim)
   if(!end){
    g.box(x,s*2.242,spring,.621,.534,-.419-spring,trim)
    g.drum(x,s*2.477,spring,.164,.197,-.644-spring,trim,'Stone',8)
    g.drum(x,s*2.477,-.648,.198,.372,.356,trim,'Stone',8)
   }
  }
 }
}
module.exports={rhythm,courtView,gallery,bands,balustrade,pier,undercroft}
