// A desk in the window embrasure and low side cabinets. Fit to the
// apothem of the room, leaving the compass and the path to the arch free.
function fit(g,{C,gold},p,use){
 const {box,bar,drum,band,hoop,face,loft}=g
 const metal='Metal',paint='Pigment',oak='c48451',dark='7d452f',ink='423146'
 const wood=(x,y,z,w,d,h,c=oak)=>box(x,y,z,w,d,h,c,'Chestnut')
 const y=.83-p,z=.872,pi=Math.PI
 const edge=(h,a,b)=>[
  [-a+.06,-b],[a-.06,-b],[a,-b+.06],[a,b-.06],
  [a-.06,b],[-a+.06,b],[-a,b-.06],[-a,-b+.06]
 ].map(([x,v])=>[x,y+v,h])
 loft(edge(.746,.543,.226),edge(.798,.61,.279),'Chestnut',dark)
 loft(edge(.798,.61,.279),edge(.811,.61,.279),metal,gold)
 loft(edge(.811,.626,.29),edge(z,.605,.27),'Chestnut',oak)
 wood(0,y,.237,.93,.062,.085,dark)
 for(const s of [-1,1]){
  const x=.449*s
  wood(x,y,0,.143,.448,.069,dark)
  for(const v of [-.147,.147]){
   const b=y+v
   drum(x,b,.069,.074,.045,.136,oak,'Chestnut',8)
   band(x,b,.205,.052,.356,dark,'Chestnut',8)
   band(x,b,.561,.064,.033,gold,metal,8)
   drum(x,b,.594,.056,.112,.152,oak,'Chestnut',8)
  }
  bar([x,y+.167,.459],[x*.55,y+.167,.755],.06,.055,oak,'Chestnut')
 }
 const books=['a53e35','25475f','683e50','41706a','89422e','453359','a47749']
 function light(x,b,h){
  drum(x,b,h,.086,.038,.034,gold,metal)
  band(x,b,h+.034,.022,.098,gold,metal)
  drum(x,b,h+.132,.027,.074,.046,gold,metal)
  band(x,b,h+.178,.034,.172,'ffe8ae',paint)
  drum(x,b,h+.35,.016,.035,.048,'ffb951','Flame',7)
  drum(x,b,h+.398,.035,.003,.076,'ffe195','Flame',7)
 }
 function vial(x,b,h,i){
  const r=.059+.009*(i%4),c=['2d7e79','964054','6b68ab','398a59','c96d26'][i%5]
  drum(x,b,h,r*.72,r,.114,c,paint,10)
  drum(x,b,h+.114,r,.03,.056,c,paint,10)
  band(x,b,h+.17,.031,.054,c,paint,10)
  band(x,b,h+.218,.043,.017,gold,metal,10)
  drum(x,b,h+.235,.028,.032,.034,oak,'Chestnut',8)
  band(x,b,h+.055,r+.003,.026,'ffe3ab',paint,10)
 }
 // Keep the side windows clear above their sills.
 for(const s of [-1,1]){
  const x=(p-.702)*s
  wood(x,0,.031,.394,1.07,.094,dark)
  for(const v of [-.482,.482])wood(x,v,.125,.354,.069,.618)
  for(const h of [.125,.425,.725])wood(x,0,h,.38,.898,.039)
  wood(x,0,.764,.423,1.076,.061,dark)
  box(x,0,.825,.402,1.04,.012,gold,metal)
  for(let j=0;j<2;j++)for(let i=0;i<9;i++){
   const h=.164+j*.3,a=.174+.024*((7*i+j+(s+1))%4)
   const v=(i-4)*.094
   if(use==='herbs'&&j){
    if(i%2===0)vial(x,v,h,i)
    continue
   }
   box(x,v,h,.249,.085,a,books[(i+3*j+s+1)%7],paint)
   for(const k of [.021,a-.033])box(x-.125*s,v,h+k,.007,.084,.009,gold,metal)
  }
  if(s===1)light(x,.25,.837)
  else if(use==='herbs')vial(x,.22,.837,1)
  else{
   for(let i=0;i<3;i++){
    const h=.837+.067*i
    box(x,0,h,.251,.376,.067,books[i],paint)
    box(x+.012,0,h+.01,.236,.356,.046,'ecd5a1',paint)
   }
  }
 }
 if(use==='reading'){
  // Two sloping leaves with gilt corners, a rubric and a silk bookmark.
  for(const s of [-1,1]){
   const pt=(a,v,h)=>[s*a,y+v,z+h+.2*a-.23*v+.052]
   const page=(a,b,h,c)=>{
    const v=[pt(0,-b,h),pt(a,-b,h),pt(a,b,h),pt(0,b,h)]
    if(s<0)v.reverse()
    loft(v,v.map(([x,y,z])=>[x,y,z+.018]),paint,c)
   }
   page(.357,.232,0,'852e21')
   page(.338,.214,.018,'ffe1a3')
   for(let i=0;i<10;i++){
    const v=.154-.034*i
    bar(pt(.044,v,.039),pt(i===9?.162:.295,v,.039),.008,.004,i===0?'ba4235':ink,paint)
   }
  }
  bar([0,y+.114,z+.069],[0,y+.272,z+.033],.034,.006,'ac2922',paint)
  light(-.482,y-.084,z)
  band(.47,y+.02,z,.068,.082,ink,paint,8)
  band(.47,y+.02,z+.082,.055,.019,gold,metal,8)
  const nib=[.47,y+.02,z+.1],tip=[.55,y-.095,z+.472]
  bar(nib,tip,.012,.012,gold,metal)
  for(const s of [-1,1])face([[.495,y-.016,z+.216],[.522+.063*s,y-.063,z+.357],tip],paint,'eee1ba')
 }else if(use==='stars'){
  box(0,y,z,.974,.46,.011,'21335b',paint)
  for(const v of [-.202,.202])box(0,y+v,z+.011,.941,.009,.003,gold,metal)
  for(const s of [-1,1])for(let j=0;j<5;j++)band(s*(.239+.05*j),y+.139*Math.sin(5*j),z+.011,.012,.003,gold,metal,5)
  drum(0,y,z+.011,.177,.135,.053,dark,'Chestnut')
  drum(0,y,z+.064,.145,.048,.085,gold,metal)
  band(0,y,z+.149,.021,.423,gold,metal,8)
  const center=[0,y,z+.572]
  for(const [r,u,v] of [[.42,[1,0,0],[0,0,1]],[.364,[.8,0,-.6],[0,1,0]],[.316,[.6,0,.8],[0,1,0]],[.274,[1,0,0],[0,.8,.6]]])
   hoop(center,r,.014,u,v,gold,metal,32)
  g.jewel(...center,.137)
  for(const [x,h,c] of [[-.2912,.2184,'e19841'],[.1896,.2528,'52a4bd'],[.2912,-.2184,'bd4936']]){
   drum(x,y,center[2]+h-.057,.009,.055,.057,c,paint,8)
   drum(x,y,center[2]+h,.055,.009,.057,c,paint,8)
  }
 }else if(use==='herbs'){
  for(let i=0;i<4;i++)vial(-.452+.176*i,y+(i%2?.087:-.07),z,i)
  const x=.338
  drum(x,y,z,.106,.152,.212,'b75236',paint)
  band(x,y,z+.188,.167,.046,gold,metal)
  band(x,y,z+.234,.147,.008,dark,paint)
  for(let i=0;i<13;i++){
   const a=i*2.4,l=.16+.103*Math.cos(i*3),h=z+.38+.146*(i%3)
   const pt=(r,v,b)=>[x+r*Math.cos(a)-v*Math.sin(a),y+r*Math.sin(a)+v*Math.cos(a),b]
   const root=pt(.028,0,z+.237),tip=pt(l,0,h+.057),mid=pt(l*.55,0,h)
   for(const s of [-1,1]){
    const k=pt(l*.55,s*.067,h-.05)
    face([root,k,mid],paint,s<0?'578243':'395f32')
    face([mid,k,tip],paint,s<0?'85a842':'4e873c')
   }
  }
 }
}
module.exports={fit}
