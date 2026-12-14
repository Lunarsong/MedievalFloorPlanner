// All furnishings are reusable meshes. Their fronts face south in local
// coordinates. Leave the four passage axes and the stair landing free.
const uses={library:'Library',study:'Observatory',alchemy:'Alchemy',chamber:'Bedchamber',council:'Council room',throne:'Throne room',stores:'Stores',empty:'Unfurnished'}
const usesFor=(type,id,f)=>{
 if(type==='keep')return ['throne','council','library','chamber','study'][f%5]
 if(type==='gate')return f?'council':'stores'
 if(id==='Library'||id==='Archives')return f%3===2?'study':'library'
 if(id==='Alchemy')return f%2?'library':'alchemy'
 if(type==='orrery')return ['study','library','council','alchemy','chamber'][f%5]
 if(type==='drum')return ['stores','chamber','library'][f%3]
 return ['council','study','chamber','library','alchemy','chamber'][(f+id.length)%6]
}
const wood='Chestnut',paint='Pigment',metal='Metal',oak='dca76d',dark='87503e',edge='efc384',ink='3b2430'
const colors=['954545','315c71','8d5835','386253','70416d','303453','b2723b','9a3a2a','4a6a78']
const pi=Math.PI
function furnishing(g,key,{C,gold,trim}){
 const {bar,box,drum,band,hoop,face,star}=g
 const timber=(x,y,z,w,d,h,c=oak)=>box(x,y,z,w,d,h,c,wood)
 function candle(x,y,z,h=.24){
  drum(x,y,z,.095,.058,.07,gold,metal,8)
  band(x,y,z+.07,.044,h,'fff0ce',paint,8)
  drum(x,y,z+h+.07,.036,.005,.115,'ffe591','Flame',6)
 }
 function openBook(x,y,z){
  for(const s of [-1,1]){
   const pt=(a,b,h)=>[x+s*a,y+b,z+h+a*.24]
   const q=(a,b,h)=>[pt(0,-b,h),pt(a,-b,h),pt(a,b,h),pt(0,b,h)]
   const panel=(a,b,h,col)=>face(s>0?q(a,b,h):q(a,b,h).reverse(),paint,col)
   panel(.334,.22,.012,'6f2a24')
   panel(.312,.207,.028,'ffdfac')
   for(let j=0;j<7;j++){
    const t=.116-j*.041
    bar(pt(.035,t,.032),pt(j===6?.178:.277,t,.032),.008,.004,'6f3d33',paint)
   }
  }
 }
 function chair(x,y,tall){
  const w=tall?.91:.62,a=w*.42,h=tall?1.86:1.04
  for(const s of [-1,1]){
   timber(x+a*s,y-.212,.01,.077,.079,.52,dark)
   timber(x+a*s,y+.219,0,.093,.093,h,dark)
   drum(x+a*s,y+.219,h,.088,.006,.186,gold,metal,6)
   if(tall){
    timber(x+a*s,y-.212,.48,.09,.08,.36)
    timber(x+a*s,y,.8,.139,.644,.078)
   }
  }
  timber(x,y,.421,w,.57,.114)
  box(x,y,.535,w*.89,.518,.073,C.cloth,paint)
  timber(x,y+.219,.57,w-.093,.082,h-.584)
  box(x,y+.159,.67,w-.213,.046,h-.752,C.cloth,paint)
  timber(x,y+.22,h-.093,w+.091,.149,.111,edge)
  if(tall){
   g.prism([[x-w/2,h],[x+w/2,h],[x,h+.432]],y+.12,.17,oak,wood)
   star(x,y+.125,h-.37,.24)
   star(x,y+.1,h+.133,.112)
  }
 }
 function table(w,d,h){
  for(const a of [-1,1])for(const s of [-1,1]){
   const x=a*(w/2-.126),y=s*(d/2-.105)
   timber(x,y,0,.102,.102,h-.093,dark)
   timber(x,y,.037,.145,.145,.105)
   box(x,y,h-.27,.116,.116,.061,gold,metal)
  }
  timber(0,0,h-.212,w-.136,d-.142,.126,dark)
  timber(0,0,h-.112,w,d,.112)
  box(0,0,h-.081,w+.01,d+.01,.021,gold,metal)
 }
 if(key==='Bookcase'){
  // Six hand-coloured rows. Only the visible spines and top edges
  // need geometry, the recessed backing closes the gaps between them.
  timber(0,.19,.095,1.89,.097,2.98,dark)
  for(const s of [-1,1]){
   timber(s*.903,0,0,.115,.57,3.126)
   timber(s*.903,-.295,.14,.06,.042,2.81,edge)
   for(const z of [.12,2.86])box(s*.903,-.022,z,.166,.666,.093,gold,metal)
  }
  for(const [z,w,d,h,c] of [[0,1.99,.63,.17,dark],[2.99,1.98,.644,.129,dark],[3.12,2.087,.73,.114,edge]])
   timber(0,0,z,w,d,h,c)
  for(let row=0;row<=6;row++){
   const z=.164+row*.464
   timber(0,0,z,1.74,.527,.059)
   if(row===6)break
   let x=-.839
   for(let i=0;x<.785;i++){
    const k=row*53+i*13,dx=Math.min(.832-x,.071+.078*(.5+.5*Math.sin(k*1.72))),h=.273+.114*Math.cos(k*.38)**2
    const y=-.234+.049*Math.sin(k*3.88),b=z+.06,top=b+h,r=x+dx-.006
    face([[x,y,b],[r,y,b],[r,y,top],[x,y,top]],paint,colors[(i*5+row*7+(k%7))%colors.length])
    face([[x,y,top],[r,y,top],[r,.087,top],[x,.087,top]],paint,'e8cca4')
    if(i%3!==1)for(const t of [.16,.83]){
     const a=b+t*h
     face([[x,y-.003,a],[r,y-.003,a],[r,y-.003,a+.014],[x,y-.003,a+.014]],metal,gold)
    }
    x+=dx
   }
  }
  g.prism([[-.85,3.234],[.85,3.234],[.41,3.52],[0,3.73],[-.41,3.52]],-.21,.39,dark,wood)
  for(const s of [-1,1])bar([0,-.215,3.743],[s*.897,-.215,3.23],.078,.087,edge,wood)
  star(0,-.224,3.427,.16)
 }else if(key==='Desk'||key==='Laboratory'){
  table(1.72,.755,.842)
  candle(-.667,.143,.842,.31)
  if(key==='Laboratory'){
   for(let j=0;j<7;j++){
    const x=-.44+.192*j,y=j%2?.18:-.097,r=.09+.052*(j%3===2),z=.846
    const c=['1d8992','6ea34b','774688','ac423a'][j%4]
    drum(x,y,z,r*.56,r,.118,c,paint,8)
    drum(x,y,z+.118,r,.042,r,c,paint,8)
    band(x,y,z+.118+r,.041,r,c,paint,8)
    band(x,y,z+.118+2*r,.054,.045,gold,metal,8)
   }
  }else{
   openBook(0,-.07,.842)
   for(let j=0;j<3;j++)box(.546,.064,.842+j*.078,.378,.41,.076,colors[j+3],paint)
   band(-.496,-.047,.842,.072,.119,ink,paint,7)
   bar([-.49,-.04,.91],[-.58,-.06,1.246],.024,.028,edge,paint)
  }
 }else if(key==='Seat')chair(0,0,false)
 else if(key==='Throne'){
  box(0,0,0,2.42,1.56,.144,trim)
  box(0,.144,.144,2.08,1.269,.111,C.edge)
  chair(0,-.069,true)
  for(const s of [-1,1]){
   timber(s*1.169,.441,.144,.239,.436,3.388,dark)
   for(const z of [.226,3.146])box(s*1.169,.441,z,.371,.53,.259,gold,metal)
   bar([s*1.237,.422,3.364],[0,.422,4.461],.542,.233,oak,wood)
   bar([s*1.237,.166,3.382],[0,.166,4.471],.073,.072,gold,metal)
  }
  g.banner(0,.512,4.027,1.681,2.217)
  for(const s of [-1,1]){
   timber(s*.778,.61,.248,.156,.156,3.87,dark)
   drum(s*.778,.61,4.116,.16,.01,.347,gold,metal,6)
   band(s*.89,-.386,.25,.09,1.09,gold,metal,8)
   candle(s*.89,-.386,1.34,.41)
  }
 }else if(key==='Chart'){
  table(2.62,1.11,.871)
  box(0,0,.872,1.93,.886,.009,'e9c28d',paint)
  for(const i of [-1,1]){candle(i*1.139,-.298,.871);chair(i*.652,.92,false)}
  hoop([0,0,.889],.332,.01,[1,0,0],[0,1,0],'97534a',paint,16)
  for(let j=0;j<4;j++)bar([-.8+.252*j,-.347,.891],[.021+.218*j,.364,.891],.011,.006,ink,paint)
 }else if(key==='Bed'){
  for(const s of [-1,1])for(const t of [-1,1]){
   const x=.759*s,y=t*1.058
   timber(x,y,0,.119,.119,2.637,dark)
   for(const z of [.11,.61,2.38])box(x,y,z,.154,.154,.115,gold,metal)
   drum(x,y,2.64,.125,.004,.24,gold,metal,6)
  }
  timber(0,0,.349,1.56,2.21,.234)
  timber(0,1.034,.582,1.544,.124,.839)
  box(0,0,.583,1.46,2.05,.21,'f9dfbd',paint)
  for(const x of [-.35,.35])box(x,.72,.794,.629,.426,.138,'fff5d3',paint)
  box(0,-.273,.796,1.51,1.493,.069,C.cloth,paint)
  box(0,-.813,.866,1.52,.067,.021,gold,paint)
  box(0,0,2.51,1.636,2.23,.166,C.cloth,paint)
  box(0,0,2.569,1.654,2.251,.035,gold,metal)
  for(const x of [-.691,.691])box(x,.774,.756,.114,.562,1.81,C.cloth,paint)
 }else if(key==='Bedside'){
  table(.724,.642,.651)
  candle(.02,.12,.651,.303)
  box(-.06,-.133,.653,.422,.219,.094,'412e51',paint)
  box(-.062,-.148,.664,.392,.225,.064,'f2daa7',paint)
 }else if(key==='Brazier'){
  drum(0,0,0,.451,.293,.268,trim)
  drum(0,0,.267,.182,.096,1.104,C.edge,metal,8)
  drum(0,0,1.37,.162,.423,.255,gold,metal,8)
  band(0,0,1.616,.472,.091,C.edge,metal,8)
  for(let i=0;i<6;i++){
   const x=.198*Math.sin(i*pi/3),y=.198*Math.cos(i*pi/3)
   drum(x,y,1.707,.126,.013,.38+.144*Math.cos(i*2),'ffb543','Fire',6)
  }
  drum(0,0,1.721,.182,.021,.734,'ffe790','Flame',7)
 }else if(key==='Globe'){
  drum(0,0,0,.53,.412,.21,trim)
  drum(0,0,.21,.21,.128,.76,dark,wood)
  drum(0,0,.97,.18,.41,.132,gold,metal)
  for(const [a,b,r] of [[.53,.23,.68],[1.36,.44,.735],[.68,1.86,.794],[1.15,2.57,.843]]){
   const u=[Math.cos(b),Math.sin(b),0],v=[-Math.sin(b)*Math.cos(a),Math.cos(b)*Math.cos(a),Math.sin(a)]
   hoop([0,0,1.883],r,.028,u,v,gold,metal,24)
  }
  if(C.tile==='Slates')band(0,0,1.103,.047,.656,gold,metal)
  g.jewel(0,0,1.883,.39)
 }else if(key==='Chandelier'){
  band(0,0,3.19,.038,1.51,gold,metal,6)
  hoop([0,0,3.225],.756,.047,[1,0,0],[0,1,0],C.edge,metal,12)
  for(let j=0;j<6;j++){
   const x=.756*Math.cos(j*pi/3),y=.756*Math.sin(j*pi/3)
   bar([0,0,3.96],[x,y,3.258],.029,.031,gold,metal)
   candle(x,y,3.26,.17)
  }
  drum(0,0,3.02,.036,.147,.226,gold,metal,8)
 }else if(key==='Crates'){
  for(const [x,y,z] of [[-.43,0,0],[.43,.04,0],[-.27,.02,.751]]){
   timber(x,y,z,.797,.74,.75)
   for(const s of [-1,1]){
    timber(x+s*.344,y,z,.094,.81,.751,dark)
    timber(x,y,z+.325+s*.305,.86,.829,.094,dark)
   }
   bar([x-.31,y-.389,z+.086],[x+.31,y-.389,z+.65],.067,.079,edge,wood)
  }
 }else if(key==='Carpet'){
  const panel=(x,y,w,d,h,c)=>face([[x-w,y-d,h],[x+w,y-d,h],[x+w,y+d,h],[x-w,y+d,h]],paint,c)
  panel(0,0,1.477,2.212,.008,C.edge)
  panel(0,0,1.426,2.163,.009,gold)
  panel(0,0,1.365,2.105,.01,C.cloth)
  for(const s of [-1,1])for(let j=-4;j<=4;j++){
   const y=j*.439,x=s*1.229
   face([[x-.077,y,.012],[x,y-.142,.012],[x+.077,y,.012],[x,y+.142,.012]],paint,edge)
  }
 }
}
function furnish(n,s,f,put,K,lamps){
 const {id,at:[x,y],half:[R],type}=n,defaultUse=usesFor(type,id,f)
 const use=n.rooms?.[f]||defaultUse,dir=s.sign,large=R>6
 const place=(key,u,v,a=0)=>{
  const X=x+dir*u,Y=y+dir*v
  // Keep a path from the central aisle to each new arch. A diagonal
  // passage can otherwise land behind a bookcase, desk or bed.
  if(key!=='Carpet'&&n.lookouts?.some(({center:[a,b],dx,dy,p,start})=>{
   if(f<start)return false
   const along=(a-X)*dx+(b-Y)*dy-p
   return along<4.1&&Math.abs((a-X)*dy-(b-Y)*dx)<(key==='Bed'?2.19:1.69)
  }))return
  put(f,key+'@interior',X,Y,5*f,a+(dir===1?0:180),()=>K.shape(g=>furnishing(g,key,K)))
  const height={Bedside:1.19,Desk:1.355,Chart:1.48,Laboratory:1.36,Throne:1.97,Brazier:2.22,Chandelier:3.16,Globe:1.9}[key]
  if(height)lamps.push([X,Y,5*f+height,key==='Globe'&&K.C.tile!=='Slates'?'blue':'warm',key==='Brazier'?62:key==='Chandelier'?31:key==='Bedside'?16:6])
 }
 if(use!=='empty'){
  const far=large?R-1.7:4.34,near=large?3.94:2.62
  place('Chandelier',0,0)
  if(type==='keep')for(const a of [-1,1])for(const b of [-1,1])place('Chandelier',a*5.41,b*5.81)
  if(type!=='gate')place('Carpet',-near-.38,0)
  const book=(v)=>place('Bookcase',-far,v,90)
  if(use==='library'){
   for(const side of [-1,1]){
    book(side*2.04)
    place('Bookcase',-2.03,side*far,side>0?0:180)
    if(large){
     book(side*4.26)
     place('Bookcase',-4.19,side*far,side>0?0:180)
     place('Desk',-near,side*2.74,90)
     place('Seat',-near+.94,side*2.74,-90)
    }
   }
   if(!large){
    place('Desk',-2.61,1.48,90)
    place('Globe',-2.69,-1.595)
   }else place('Globe',-near-2.18,-1.94)
  }else if(use==='study'||use==='alchemy'){
   book(2.029)
   place(use==='alchemy'?'Laboratory':'Desk',-far+.415,-1.953,90)
   place('Globe',-2.068,far)
   if(large){
    book(-3.96)
    place('Desk',-near,2.04,90);place('Seat',-near+.94,2.04,-90)
    place('Bookcase',-2.12,-far,180)
    place('Globe',-near,-2.15)
   }
  }else if(use==='chamber'){
   place('Bed',-far+.468,2.01,90)
   place('Desk',-far,-1.946,90)
   place('Seat',-far+.87,-1.946,-90)
   if(large)place('Bedside',-far+.263,3.34,90)
   if(large){book(-4.11);place('Bookcase',-3.86,far);place('Crates',-2.114,-far)}
  }else if(use==='council'){
   place('Chart',large?-near:-2.398,large?3.1:3.44)
   place(large?'Bookcase':'Crates',-far,-1.94,90)
   if(large){book(2.1);place('Desk',-near,-2.618,90);place('Globe',-2.09,-far)}
  }else if(use==='throne'){
   // The keep has a clear northern wall. On custom plans flank the
   // centre aisle instead if this side contains a doorway.
   const central=type==='keep'&&!n.ports.has('2-'+f)
   place('Throne',central?0:-2.31,far,0)
   if(central){
    place('Carpet',0,far-2.64)
    for(const a of [-1,1]){
     place('Seat',a*2.29,far-.24)
     place('Seat',a*3.483,far-.24)
     place('Brazier',a*2.52,far-2.12)
    }
    place('Chart',-4.86,-3.27,90)
   }
   place('Crates',-far,-2.01,90)
  }else if(use==='stores'){
   for(const a of [-1,1])place('Crates',-far,a*2.027,90)
  }
 }
 return {id,at:n.at,f,use,defaultUse,sign:s.sign}
}
module.exports={uses,usesFor,furnish}
