// Furnishing modules repeat along the free rectangle found by the grid solver.
// All lengths are metres. Local +Y points toward the teaching end of the hall.
const finishes={
 hallLight:{classic:'Automatic',crystal:'Crystal chandeliers',candles:'Candle wheels',lanterns:'Paired lanterns'},
 ribFinish:{classic:'Carved stone',illuminated:'Enamel and gold'},
 wingFit:{classic:'Unfurnished',alcoves:'Beds and desks'},
 wingWindows:{classic:'Single lancets',tracery:'Grouped tracery'},
 hallCrest:require('./ridge-lantern.cjs').styles,
 hallGable:{classic:'Match hall front',lancets:'Three lancets'}
}
const uses={classic:'Central orrery',dining:'Dining hall',assembly:'Assembly seating',open:'Open floor'}
const wood='Chestnut',cloth='Pigment',metal='Metal'
const chairColumns=[2.6,3.47,4.34,5.21,6.08],chairRows=[-1.4,0,1.4]
const timber='df9960',dark='9d6045',cream='fff1cc'
const colour=K=>K.C.cloth==='076294'?'287778':K.C.cloth
function aisle(g,K){
 const {box}=g
 box(0,0,.005,3.58,4.49,.012,colour(K),cloth)
 for(const side of [-1,1]){
  box(1.64*side,0,.017,.056,4.49,.009,K.gold,metal)
  box(1.49*side,0,.017,.034,4.49,.009,cream,cloth)
 }
}
function settings(g,K){
 const {box,bar,band,drum}=g
 aisle(g,K)
 for(const s of [-1,1]){
  const x=4.18*s
  for(const [axis,width,h] of [[x,1.63,.94],[s*5.53,.44,.49],[s*2.86,.44,.49]]){
   box(axis,0,h-.126,width,4.36,.126,timber,wood)
   box(axis,0,h-.207,width-.08,4.27,.081,dark,wood)
   box(axis,0,.23,.107,3.44,.115,timber,wood)
   for(const t of [-1,1]){
    box(axis,t*1.68,0,width*.85,.25,.087,timber,wood)
    box(axis,t*1.68,.087,width*.46,.145,h-.294,dark,wood)
    if(width>1)for(const sign of [-1,1])bar([axis,t*1.68,.19],[axis+sign*.62,t*1.68,h-.196],.094,.112,timber,wood)
   }
  }
  box(x,0,.94,.5,4.398,.016,colour(K),cloth)
  for(const j of [-1,1]){
   box(x+.21*j,0,.956,.027,4.398,.006,K.gold,metal)
   box(x,2.19*j,.41,.5,.018,.53,colour(K),cloth)
   box(x,2.19*j,.429,.512,.026,.042,K.gold,metal)
   const y=j*1.14
   drum(x,y,.958,.128,.042,.11,K.gold,metal,8)
   band(x,y,1.068,.036,.243,K.gold,metal,8)
   drum(x,y,1.311,.043,.105,.069,K.gold,metal,8)
   band(x,y,1.38,.063,.34,cream,cloth,8)
   drum(x,y,1.72,.043,.006,.126,'ffcf6a','Flame',6)
  }
  for(const a of [-1.63,-.54,.54,1.63])for(const t of [-1,1]){
   const u=x+t*.503
   drum(u,a,.941,.136,.20,.039,'d8af6c',metal,10)
   band(u,a,.98,.178,.009,cream,cloth,10)
   const y=a+.31
   band(u,y,.942,.08,.02,K.gold,metal,8)
   band(u,y,.962,.028,.086,K.gold,metal,6)
   drum(u,y,1.048,.044,.093,.126,K.gold,metal,8)
  }
  // A faceted vase and a small, asymmetric spray of flowers.
  drum(x,0,.958,.116,.17,.209,'568989',cloth,8)
  drum(x,0,1.167,.17,.088,.116,'568989',cloth,8)
  band(x,0,1.283,.098,.025,K.gold,metal,8)
  for(let i=-2;i<=2;i++){
   const a=x+Math.sin(i*2.7)*.164,b=i*.117,z=1.76-.082*Math.abs(i)
   bar([x,0,1.29],[a,b,z],.026,.024,'457458',cloth)
   const leaf=[a+.085*(i%2?-1:1),b+.082,z-.114]
   bar([x+(a-x)*.48,b*.48,1.43],leaf,.054,.023,'518352',cloth)
   drum(a,b,z-.052,.022,.082,.069,i%2?'cca4ef':'8665c2',cloth,6)
   drum(a,b,z+.017,.082,.042,.057,i%2?'ddafff':'a686db',cloth,6)
  }
 }
}
function chairs(g,K){
 const {box}=g
 aisle(g,K)
 for(const s of [-1,1])for(const a of chairColumns)for(const y of chairRows){
  const x=s*a
  for(const j of [-1,1]){
   box(x+.276*j,y+.226,0,.072,.073,.476,dark,wood)
   box(x+.276*j,y-.226,0,.072,.073,1.11,dark,wood)
   box(x+.276*j,y-.226,1.11,.082,.086,.054,K.gold,metal)
  }
  box(x,y,.421,.665,.587,.093,timber,wood)
  box(x,y,.514,.59,.51,.057,colour(K),cloth)
  box(x,y-.22,.689,.5,.067,.344,colour(K),cloth)
  box(x,y-.22,1.033,.546,.091,.062,timber,wood)
  box(x,y-.261,.965,.495,.02,.028,K.gold,metal)
 }
}
function obstructed(a,b,radius){
 return chairColumns.some(x=>Math.abs(x-a)<.333+radius)&&chairRows.some(y=>Math.abs(y-b)<.294+radius)
}
function medallion(g,K){
 aisle(g,K)
 const {hoop,band,face}=g
 band(0,0,.018,1.245,.011,'234256',cloth,32)
 for(const r of [1.03,1.19])hoop([0,0,.033],r,.015,[1,0,0],[0,1,0],K.gold,metal,32)
 const point=(i,r)=>[Math.cos(i*Math.PI/8)*r,Math.sin(i*Math.PI/8)*r,.043]
 for(let i=0;i<16;i+=2){
  const tip=point(i,i%4?.72:1.11),mid=point(i,0)
  face([mid,point(i-1,.34),tip],metal,K.gold)
  face([mid,tip,point(i+1,.34)],metal,cream)
 }
}
// Fold both sides of the north wall together. A mirrored pair fits
// only where both brackets clear the window tracery and the end rose.
function standardBay({plan,surfaces},{x,y,D,R},h){
 const blocked=[]
 for(const [,key,u,v,z,a] of plan){
  if(z||a!==180||Math.abs(v-y-D)>.01)continue
  function opening(offset,r){
   const centre=Math.abs(u-x-offset)
   blocked.push([centre-r,centre+r])
  }
  for(const [offset,,r] of surfaces[key]?.openings||[])opening(offset,r)
  if(key.startsWith('Rose@'))opening(0,Math.min(4.43,(h-6.3)*.43))
 }
 let left=1.25,best,score=-Infinity
 const preferred=R*.47
 for(const [lo,hi] of [...blocked.sort((a,b)=>a[0]-b[0]),[R,R]]){
  const right=Math.min(lo,R-.8)
  const width=Math.min(R*.182,2.1,(right-left-.34)/1.24)
  if(width>=.73){
   const gap=.17+width*.62
   const d=Math.max(left+gap,Math.min(preferred,right-gap))
   const rank=width-.063*Math.abs(d-preferred)
   if(rank>score){best=[d,width];score=rank}
  }
  left=Math.max(left,hi)
 }
 return best
}
function standards(g,K,d,width,h,barrel){
 for(const s of [-1,1]){
  const x=s*d,top=h*.66
  g.banner(x,0,top,width,Math.min(h*.295,4*width))
  for(const sign of [-1,1]){
   const u=x+sign*.45*width
   const anchor=barrel?barrel.axis+Math.sqrt(barrel.radius**2-u*u):h-.08
   g.bar([u,.87,top],[u,.87,anchor],.051,.051,K.gold,metal)
   g.band(u,.87,top+.05,.091,.194,K.gold,metal,8)
  }
 }
}
module.exports={finishes,uses,settings,chairs,obstructed,medallion,standardBay,standards}
