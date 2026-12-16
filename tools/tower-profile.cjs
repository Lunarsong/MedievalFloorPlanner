// A tower is a set of planes at measured distances from the stair hall.
// The same intersections define the slab, wing cuts, wall lengths and eaves.
const options={
 towerShape:{auto:'By roof type',octagon:'Octagon',chamfer:'Clipped square',square:'Square',round:'Round · 12 sides'},
 towerWindows:{auto:'By building',slit:'Arrow slits',lancet:'Tall lancets',great:'Great lights',stacked:'Stacked tracery'},
 buttresses:{auto:'By building',plain:'Plain corners',stepped:'Stepped',pinnacle:'Stepped with pinnacles'},
 turretLevels:{single:'Top floor',double:'Top two floors',stepped:'Stepped · 3, 2, 1',full:'Down to ground'},
 turretGlass:{auto:'By palette',plain:'Plain panes',azure:'Azure & amber',ruby:'Ruby & amber'},
 cluster:{none:'Single tower',pair:'Twin turrets',trio:'Stepped trio'},
 apex:{centre:'Centred',west:'Sweep west',east:'Sweep east'},
 gallery:{none:'None',S:'South gallery',E:'East gallery',N:'North gallery',W:'West gallery'},
 portal:{plain:'Standard',carved:'Carved Gothic'},
 vault:{none:'Standard',rib:'Rib vault',star:'Star vault'},
 stairTurret:{inside:'Inside',N:'North turret',E:'East turret',S:'South turret',W:'West turret'}
}
const defaults=Object.fromEntries(Object.entries(options).map(([k,v])=>[k,Object.keys(v)[0]]))
const supports=type=>['spire','dome','orrery','crown','drum'].includes(type)
function outline(r,R){
 const shape=supports(r.type)&&r.towerShape!=='auto'?r.towerShape:r.type==='drum'?'round':'octagon'
 const N=shape==='square'?4:shape==='round'?12:8
 const distance=i=>shape==='chamfer'&&i%2?R*1.13:R
 const a=2*Math.PI/N
 const distances=Array.from({length:N},(_,i)=>distance(i))
 const polygon=distances.map((d,i)=>{
  const h=(distance(i+1)-d*Math.cos(a))/Math.sin(a)
  return [d*Math.sin(i*a)+h*Math.cos(i*a),-d*Math.cos(i*a)+h*Math.sin(i*a)]
 })
 return {N,shape,polygon,distances}
}
const turn={N:0,E:270,S:180,W:90}
function towerSide(r,core){
 const side=r.stairTurret
 if(!supports(r.type)||!core?.N||side==='inside')return
 const face=['S','E','N','W'].indexOf(side)
 const roll=turn[side]
 const [dx,dy]=[[0,-1],[1,0],[0,1],[-1,0]][face]
 // Test the entire turret, including the sloped foot and roof overhang.
 const hit=(x,y)=>{
  const u=x*2+1-core.at[0],v=-y*2-1-core.at[1]
  const d=u*dx+v*dy
  return Math.abs(u*dy-v*dx)<3.65&&d>core.R&&d<core.R+10
 }
 const busy=r.rows.some((line,y)=>[...line].some((c,x)=>c!=='.'&&hit(x,y)))
 if(busy||r.ports.some(mark=>mark.startsWith(face+'-'))||
  r.bays.some(([,x,y,s])=>s===side&&hit(x+dx,y-dy)))
  throw Error('The '+side+' stair turret needs a free tower face and 9 m beyond it. Choose another side or Inside.')
 return {side,roll,face:face*core.N/4,dx,dy}
}
// Project from an uninterrupted cardinal wall. Use the same rectangle
// for the floor, the walking chart, neighbouring plots and both editors.
function gallerySide(r,core){
 if(!supports(r.type)||r.gallery==='none')return
 const side=r.gallery,k='SENW'.indexOf(side),face=k*core.N/4
 const [dx,dy]=[[0,-1],[1,0],[0,1],[-1,0]][k]
 const [u,v]=core.polygon[face],half=Math.min(4.1,Math.abs(-u*dy+v*dx)-.39)
 const depth=2.46
 const hit=r.rows.some((row,y)=>[...row].some((c,x)=>{
  const a=2*x+1-core.at[0],b=-2*y-1-core.at[1],d=a*dx+b*dy
  return c!=='.'&&d>core.R&&d<core.R+depth+1.6&&Math.abs(-a*dy+b*dx)<half+1.6
 }))
 if(hit||r.stairTurret===side||r.ports.some(p=>p.startsWith(k+'-')))
  throw Error('Choose a gallery side clear of stairs, links and projecting wings.')
 const polygon=[[-half,0],[half,0],[half,depth],[-half,depth]].map(([a,b])=>
  [dy*a+dx*(core.R+b),-dx*a+dy*(core.R+b)])
 return {side,face,half,depth,polygon,dx,dy}
}
const turretUses={empty:'Empty',reading:'Reading nook',stars:'Star chart',herbs:'Apothecary'}
// The old rank-only walk links continue to mean the top floor.
function turretStops(data){
 return (data?.decks||[]).filter(d=>d.lookout!=null).map(({lookout:rank,side,floor,use})=>{
  const key=rank+':'+floor
  return {id:floor===data.recipe.floors-1?String(rank):key,key,rank,floor,use,
   label:(rank+1)+' · '+side+' · '+(floor?'Floor '+floor:'Ground')}
 }).sort((a,b)=>b.floor-a.floor||a.rank-b.rank)
}
module.exports={turretStops,turretUses,defaults,options,supports,outline,towerSide,gallerySide}
