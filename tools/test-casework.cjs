const assert=require('node:assert/strict')
const {compile}=require('./plan.cjs')
const {casework}=require('./campus-rooms.cjs')
const {facets}=require('./tower-fit.cjs')
const {toPlan}=require('./masonry.cjs')
const {layout}=require('./campus.cjs')

// A single component stays put as its width and shelf count respond
// to the nearest opening. A low doorway precludes even a window seat.
const wall=opening=>casework({},{
 plan:[['Floor1','Panel',0,-6,5,0]],surfaces:{Panel:{openings:[opening]}}
})
for(const [foot,rows] of [[.366,0],[.78,1],[1.39,2],[4,6]]){
 const fit=wall([0,0,1.73,foot])
 assert.equal(fit(1,0,-4.3,180)[2],rows)
 assert.equal(fit(0,0,-4.3,180)[2],6)
 assert.equal(fit(1,0,-1,180)[2],6)
}
assert.equal(wall([0,0,1.73,0])(1,0,-4.3,180),null)
const [l,r,h]=wall([0,0,1.7,.78])(1,1.82,-4.3,180)
assert.equal(h,6)
assert(l>=-1.04&&r>0&&r<.12)

let checked=0,tall=0,low=0
const books=d=>d.plan.filter(([,k])=>k.startsWith('Bookcase@'))
function verify(d){
 const core=d.levels[0].core
 const ends=facets(core)
 const [ox,oy]=core.at
 for(const [layer,key,x,y,z,a] of books(d)){
  checked++
  const c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180)
  const local=d.surfaces[key].verts
  const points=local.map(([u,v])=>[x-ox+u*c-v*s,y-oy+u*s+v*c])
  if(local.some(p=>p[2]>3))tall++
  else low++
  for(const {d:limit,v:[u,v]} of ends){
   assert(points.every(([x,y])=>x*u+y*v<=limit-.64),key+' crosses the corner of '+d.recipe.name)
  }
  for(const [floor,k,X,Y] of d.plan){
   if(floor!==layer||!k.startsWith('Globe@'))continue
   const dx=X-ox,dy=Y-oy
   assert(points.every(([x,y])=>Math.hypot(x-dx,y-dy)>.88),key+' intersects the armillary')
  }
 }
}
for(const [i,towerShape] of ['square','round','octagon','chamfer'].entries()){
 const r=toPlan({type:'spire',floors:3,towerShape,towerWindows:'stacked',rooms:{0:'library',1:'library',2:'library'}})
 const size=6+i
 const plan={...r,rows:Array(size).fill('#'.repeat(size))}
 const d=compile(plan)
 verify(d)
 assert.deepEqual(books(d),books(compile({...plan,glazing:'open'})))
}
const zenith=compile(require('../examples/buildings/Zenith.json'))
const reading=books(zenith).filter(([layer])=>layer==='Floor1')
assert.equal(reading.length,4)
for(const [,key] of reading){
 const [,left,right,rows]=key.split(',')
 assert(+right-left>=2&&+right-left<=2.9&&+rows===6,key)
}
const campus=layout(require('../examples/campuses/Asterfell.json'))
for(const b of campus.blocks.filter(b=>['Zenith','Library','Archives','Astrology','Belfry'].includes(b.id)))verify(compile(b.design))
assert(tall>20&&low>20)
console.log(checked+' case placements, '+tall+' tall and '+low+' sill-height. Wall returns, arched openings and globe clearance passed.')
