const assert=require('node:assert/strict')
const {compile,solve}=require('./plan.cjs')
const {layout,approachView}=require('./campus.cjs')
const {navigation}=require('./campus-walk.cjs')
const site=require('../examples/campuses/Asterfell.json')
const ref=require('../examples/buildings/Refectory.json')
const rose=compile(ref)
const facade=Object.entries(rose.surfaces).find(([name])=>name.startsWith('Rose@'))[1]
// The projecting buttresses carry the same courses as the hall facade.
assert(facade.faces.some((tri,i)=>facade.materials[i]==='Limestone'&&tri.every(j=>facade.verts[j][1]<-2)))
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
for(const approachStyle of [undefined,'solid','processional'])for(const approach of [0,4,6,8]){
 const d=compile({...site,nodes:[gate],links:[],approach,approachStyle,gardens:false})
 const nav=navigation(d),y=d.lo[1],x=d.gate[0]
 assert(d.components.some(c=>c.id.includes('Gatefront')))
 assert.equal(!!d.surfaces.Viaduct,!!approach)
 assert(nav.can(x,y+approachView(d.recipe)),'Gate camera starts on a clear walk')
 if(approach){
  const m=d.surfaces.Viaduct
  assert.equal(m.tints.includes('255762'),approachStyle==='processional')
  assert(m.materials.includes('Limestone'))
  if(approachStyle==='processional'){
   // Project all the flags, chamfers and inlay. Their areas must add up
   // to the deck exactly once, and no part of the mosaic may face down.
   let area=0
   for(const face of m.faces){
    const p=face.map(k=>m.verts[k])
    if(!p.some(v=>v[2]===-.016))continue
    const [[a,b],[c,e],[f,h]]=p
    const delta=((c-a)*(h-b)-(f-a)*(e-b))/2
    assert(delta>0,'Flipped paving face')
    area+=delta
   }
   assert(Math.abs(area-8*(11*approach+d.gate[1]-6-y-1))<1e-6)
  }
 }
 assert(!nav.can(x,y-11*approach-1))
 for(let t=y+2-approach*11;t<d.gate[1]+8;t+=.2)assert(nav.can(x,t),'Blocked approach at '+t)
}
assert.throws(()=>layout({...site,approach:7}),/bridge/)
assert.throws(()=>layout({...site,approachStyle:'unrecognised'}),/parapet/)
for(const [stone,material,H,w] of [['ivory','Limestone',4.5,6],['ashlar','Quarry',5,8],['midnight','Freestone',6,12]]){
 const rows=Array.from({length:16},(_,j)=>j<5||j>=11?'.'.repeat(16):'.'.repeat(8-w/2)+'#'.repeat(w)+'.'.repeat(8-w/2))
 const d=compile({...require('../examples/buildings/Dawngate.json'),gateFront:'classic',rows,ports:[],abutments:[],storeyHeight:H,stone})
 const face=d.surfaces['Gatefront@'+[w*2,H]]
 assert(face.materials.includes(material))
 // Keep a four metre corridor through the narrowest pointed reveal.
 for(const tri of face.faces){
  const p=tri.map(i=>face.verts[i])
  assert(p.every(v=>v[2]>2.3)||p.every(v=>v[0]>2)||p.every(v=>v[0]<-2),'Blocked arch')
 }
}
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
