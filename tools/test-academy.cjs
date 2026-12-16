const assert=require('node:assert/strict')
const {compile,solve}=require('./plan.cjs')
const {layout}=require('./campus.cjs')
const {navigation}=require('./campus-walk.cjs')
const site=require('../examples/campuses/Asterfell.json')
const ref=require('../examples/buildings/Refectory.json')
const rose=compile(ref)
const part=(d,id)=>d.surfaces[d.plan[d.components.findIndex(c=>c.id===id)][1]]
const id=rose.components.find(c=>c.kind==='Flashing').id
const beam=compile({...ref,ridgeWidth:180})
const rim=part(beam,id)
const xs=rim.verts.filter(p=>Math.abs(p[1]+20)<.28).map(p=>p[0])
assert(Math.abs(Math.max(...xs)-Math.min(...xs)-1.8)<.01)
for(const c of rose.components.filter(c=>['Verge','Dormer','Canopy'].includes(c.kind)))
 assert.deepEqual(part(beam,c.id),part(rose,c.id),c.id)
assert.throws(()=>solve({...ref,ridgeWidth:181}),/ridgeWidth/)
assert.throws(()=>solve({...ref,overrides:{[id]:{ridgeWidth:0}}}),/ridgeWidth/)
assert(!rose.roofs[0].profile.frames.length)
assert(compile({...ref,portal:'plain'}).roofs[0].profile.frames.length)
const wing={rows:['222....','222....','2221111','2221111','2221111','222....','222....'],floors:2,trim:'hewn'}
const pair=compile(wing)
const [a,b]=pair.components.filter(c=>c.kind==='Flashing').map(c=>c.id)
const wide=compile({...wing,overrides:{[b]:{ridgeWidth:164}}})
assert.deepEqual(part(pair,a),part(wide,a))
assert.notDeepEqual(part(pair,b).verts,part(wide,b).verts)
const tee={rows:wing.rows.map(row=>row.replace(/[12]/g,'#')),trim:'capped'}
const keys=d=>[...new Set(d.folds.map(f=>f.ridgeId).filter(Boolean))]
const ids=keys(compile(tee))
assert.equal(ids.length,2)
const single=compile({...tee,pitch:42,overrides:{[ids[0]]:{trim:'hewn',ridgeWidth:128}}})
assert.deepEqual(keys(single),ids)
assert(single.surfaces.Flashing.materials.includes('SlateEdge'))
assert(single.surfaces.Flashing.materials.includes('CutOak'))
const gate=site.nodes.find(n=>n.type==='gate')
for(const approach of [0,4,6,8]){
 const d=compile({...site,nodes:[gate],links:[],approach,gardens:false})
 const nav=navigation(d),y=d.lo[1],x=d.gate[0]
 assert(d.components.some(c=>c.id.includes('Gatefront')))
 assert.equal(!!d.surfaces.Viaduct,!!approach)
 assert(!nav.can(x,y-11*approach-1))
 for(let t=y+2-approach*11;t<d.gate[1]+8;t+=.2)assert(nav.can(x,t),'Blocked approach at '+t)
}
assert.throws(()=>layout({...site,approach:7}),/bridge/)
for(const towerShape of ['round','octagon','square','chamfer','auto']){
 const d=compile({kind:'building',type:'dome',towerShape,apex:'west'})
 const dome=Object.values(d.surfaces).find(s=>s.materials.includes('Patina'))
 assert(Object.keys(dome.smooth).length>4000,towerShape)
 const known=new Map()
 for(const [i,n] of Object.entries(dome.smooth)){
  const k=dome.verts[i].map(a=>Math.round(a*1e5)).join()
  assert(Math.abs(Math.hypot(...n)-1)<1e-6)
  if(known.has(k))assert(n.every((a,j)=>Math.abs(a-known.get(k)[j])<1e-6))
  known.set(k,n)
 }
}
console.log('Individual ridge runs and roofs, carved hall, gate, four approaches and five cupola seats passed.')
