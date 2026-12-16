// The same walkable bay forms the base of a beacon and the two
// adjoining cloister bays. The axes run north from the south landing.
const {vault,halfWalk,crown}=require('./campus-vault.cjs')
const {moulding,foil}=require('./gothic.cjs')
const {shaft}=require('./gothic-work.cjs')
const {copper}=require('./cupola.cjs')
const styles={classic:'Open approach',beacons:'Twin beacons',cloister:'Vaulted galleries'}
const d=halfWalk,landing=13.65
function order(seat,style){
 if(!seat||!['beacons','cloister'].includes(style))return null
 const x=Math.max(6.4,seat.x+.35),rear=seat.y-seat.radius+.05
 return {x,rear,start:-landing-d,bays:style==='cloister'?3:1}
}

// The spandrel follows the vault web exactly. Both faces carry a
// narrow gold arris, with a dark reveal behind the stone arch.
function arch(g,K,w){
 const {trim,gold,C}=K,n=20,r=w/2
 const line=Array.from({length:n+1},(_,i)=>{
  const t=i*2/n-1
  return [t*r,crown(t)-.052]
 })
 for(let i=0;i<n;i++){
  const [x,z]=line[i],[u,v]=line[i+1]
  g.face([[x,0,z],[u,0,v],[u,0,4.937],[x,0,4.937]],'Stone',trim)
  g.face([[x,.102,4.937],[u,.102,4.937],[u,.102,v],[x,.102,z]],'Stone',trim)
  g.face([[x,.102,z],[u,.102,v],[u,0,v],[x,0,z]],'Stone',trim)
 }
 moulding(g,line,.139,.213,.283,'f3dbac')
 moulding(g,line,-.135,.047,.045,gold,false,'Metal')
 moulding(g,line.map(([x,z])=>[x*.991,z-.104]),.16,.068,.24,trim)
 moulding(g,line.map(([x,z])=>[x*.991,z-.122]),.112,.047,.098,gold,false,'Metal')
 for(const s of [-1,1]){
  const x=s*(r-.454)
  foil(g,x,-.015,4.389,.212,gold)
  g.jewel(x,-.078,4.389,.077)
 }
}
function cap(g,K){
 const {gold,trim,C}=K
 // An octagonal transition carries the dome above the square cornice.
 g.box(0,0,0,4.217,4.217,.161,C.edge,'Metal')
 g.box(0,0,.161,4.24,4.24,.062,gold,'Metal')
 g.box(0,0,.223,4.091,4.091,.124,trim)
 const ring=(z,a,b,h,tint,mat='Stone')=>g.drum(0,0,z,a,b,h,tint,mat,16,Math.PI/16)
 ring(.347,2.042,1.835,.237,trim)
 ring(.584,1.835,1.835,.474,C.edge,'Metal')
 ring(1.058,1.861,2.21,.192,trim)
 ring(1.25,2.21,2.21,.079,gold,'Metal')
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8,x=1.806*Math.cos(a),y=1.806*Math.sin(a)
  g.drum(x,y,.81,.097,.009,.187,gold,'Metal',6)
  g.drum(x,y,.623,.009,.097,.187,gold,'Metal',6)
 }
 for(const x of [-1.67,1.67])for(const y of [-1.67,1.67]){
  g.drum(x,y,.343,.289,.206,.338,trim)
  g.band(x,y,.681,.234,.093,gold,'Metal',8)
  g.drum(x,y,.774,.223,.032,.812,C.edge,'Metal',8)
  g.jewel(x,y,1.601,.122)
 }
 copper(g,K,{R:2.09,N:48,count:8,s:2.09/6,base:1.328,rise:2.32,lean:0,carved:true,astral:true})
}
function cover(g,K,L){
 const {C,gold}=K
 // One sweep spans both vault bays, so the slate courses never restart.
 const rake=[[-2.115,.16],[-1.67,.285],[-.841,.699],[0,1.253],[.841,.699],[1.67,.285],[2.115,.16]]
 moulding(g,rake,L/2,.153,L,C.roof,false,C.tile)
 for(const x of [-2.054,2.054])g.box(x,0,.018,.169,L-.042,.095,gold,'Metal')
 g.box(0,0,1.237,.213,L-.053,.147,C.edge,'Metal')
 moulding(g,rake.map(([x,z])=>[x*1.009,z]),L/2+.054,.193,.141,gold,false,'Metal')
}
function build({K,put,lamps},[cx,cy],{x,rear,start,bays}){
 const len=rear+landing-d
 for(const s of [-1,1]){
  const X=cx+s*x,Y=cy-landing
  function part(level,name,a,b,z,rot,fn){
   put(level,name,a,b,z,rot,()=>K.shape(fn))
  }
  let end=start
  for(let i=0;i<bays;i++){
   const w=i?len/2:d*2,y=cy+end+w/2
   part(0,'CourtVault@'+[w,!i],X,y,0,90,g=>vault(g,w,false,!i,K,(a,b)=>{
    // A heavier pier takes the weight of the domed pavilion. The
    // next bay starts on this same capital, without a second post.
    const radius=i?.192:.246
    shaft(g,a,b,-.025,2.849,radius,K)
    for(const sign of [-1,1]){
     const offset=radius*.832*sign
     g.drum(a,b+offset,.262,.085,.069,2.329,K.trim,'Stone',8)
     g.band(a,b+offset,2.304,.093,.089,K.gold,'Metal',8)
    }
    g.drum(a,b,2.806,radius*1.62,radius*.617,.355,K.trim)
    g.band(a,b,.076,radius*1.633,.05,K.C.edge,'Metal',8)
   }))
   lamps.push([X,y,3.328,'warm',32])
   for(const side of [-1,1])
    part(0,'CourtArch@'+w,X+side*(d+.091),y,0,side===1?90:270,g=>arch(g,K,w))
   end+=w
  }
  for(const side of [-1,1])
   part(0,'CourtArch@'+(2*d),X,Y+side*(d+.091),0,side===1?180:0,g=>arch(g,K,2*d))
  if(bays>1)part(0,'CourtArch@'+(2*d),X,cy+end+.091,0,180,g=>arch(g,K,2*d))
  const length=end-start
  part(0,'CourtWalk@'+length,X,cy+start+length/2,0,0,g=>{
   g.box(0,0,-.213,4.15,length+.264,.216,'f2e3c7','Flags')
   for(const u of [-1,1]){
    g.box(u*1.487,0,.003,.089,length+.246,.005,K.C.edge,'Metal')
    g.box(u*1.403,0,.003,.034,length+.246,.006,K.gold,'Metal')
   }
   g.box(0,0,4.891,3.945,length+.19,.131,K.trim)
  })
  part('Roof','CourtBeacon@copper',X,Y,5.016,0,g=>cap(g,K))
  if(bays>1){
   const L=len+.223
   part('Roof','CourtRoof@'+L,X,cy+rear-L/2,5.019,0,g=>cover(g,K,L))
  }
 }
}
module.exports={styles,order,build}
