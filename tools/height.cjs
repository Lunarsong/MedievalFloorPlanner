// Expand the wall above the lintel course. All doors, opening hardware,
// sills and stair guards remain at human scale, even in great halls.
const {make,beam,merge}=require('./timber.cjs')
const {paneFace}=require('./glass.cjs')
function upperBay(r,light){
 const h=r.storeyHeight-3
 // Authored timber bays can be set into a very high vaulted wall.
 // Space the ties evenly, with glass only in the highest register.
 const count=Math.ceil(h/3)
 let mesh
 for(let i=0;i<count;i++){
  const part=register(r,h/count,light&&i===count-1)
  for(const p of part.verts)p[2]+=i*h/count
  mesh=mesh?merge(mesh,part):part
 }
 return mesh
}
function register(r,h,light){
 return make(g=>{
  const panel=(a,b,z,t)=>g.bar([a,0,(z+t)/2],[b,0,(z+t)/2],.146,t-z,'ffe4b8','Plaster')
  if(h<.4){g.bar([.07,0,h/2],[1.93,0,h/2],.186,h);return}
  const band=Math.min(.17,h*.18),top=h-band,w=r.studWidth/100
  beam(g,.055,1.945,0,top,h,.219,0,0)
  if(!light||h<1){
   panel(.065,1.935,0,top)
   const run=h>1.72?[.52,1.48]:[1]
   for(const x of run)g.bar([x,0,0],[x,0,top],w,.187)
   return
  }
  const z=Math.max(.11,top-1.79)
  panel(.06,1.94,0,z)
  g.bar([.253,0,z],[1.747,0,z],.23,.114,'d49361')
  for(const x of [.36,1,1.64]){
   g.bar([x,0,z],[x,0,top],w*.85,.19,'ba7748')
   if(x===1.64)continue
   paneFace(g,[[x,0,z],[x+.64,0,z],[x+.64,0,top],[x,0,top]],r.glazing)
   g.bar([x+.32,0,z],[x+.32,0,top],.031,.04,'43323a','Metal')
  }
  for(const t of [.36,1.64]){
   const a=t<1?.07:t,b=t<1?t:1.93
   panel(a,b,z,top)
  }
  const mid=(top+z)*.5
  g.bar([.36,0,mid],[1.64,0,mid],.092,.067)
 })
}
// Keep the kit's two-square stair opening and all four return sockets.
// Recount the treads rather than elongating the stock stair mesh.
function flight(H){
 return make(g=>{
  const count=Math.ceil(H/.19),run=4/count,rise=H/count
  for(let i=0;i<count;i++){
   const y=i*run,z=(i+1)*rise
   g.bar([.303,y+run/2,z-.026],[1.697,y+run/2,z-.026],run,.052,'efb57b')
   g.bar([.324,y+.024,z-rise/2-.052],[1.676,y+.024,z-rise/2-.052],.048,rise,'ae7047')
  }
  for(const x of [.277,1.723]){
   g.bar([x,.06,.044],[x,3.94,H-.122],.131,.217,'955633')
   for(const [y,z] of [[.096,0],[3.904,H]]){
    g.bar([x,y,z],[x,y,z+1.103],.159,.159)
    g.bar([x,y,z+1.09],[x,y,z+1.162],.202,.202,'e2a573')
   }
   g.bar([x,.096,.98],[x,3.904,H+.98],.11,.102,'eba96e')
   for(let j=1;j<19;j++){
    const t=j/19,y=.096+3.808*t,z=H*t
    g.bar([x,y,z],[x,y,z+.982],.052,.052)
   }
  }
 })
}
module.exports={upperBay,flight}
