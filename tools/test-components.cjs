const assert=require('node:assert/strict')
const fs=require('node:fs')
const {compile}=require('./plan.cjs')
const {walk}=require('./walk.cjs')
const {knobs,choices}=require('./components.cjs')
const kit=require('../models/local-meshes.json')
const recipe=require('../examples/plans/Sunlark.json')
const acorn=require('../examples/plans/Acorn.json')
const get=(doc,id)=>{
 const i=doc.components.findIndex(o=>o.id===id)
 assert(i>=0,'Missing '+id)
 const key=doc.plan[i][1]
 return doc.surfaces[key]||kit[key]
}
const meshCheck=(m,key)=>{
 for(const a of [m.verts,m.uvs])for(const q of a)assert(q.flat().every(Number.isFinite),key)
 assert(m.faces.length===m.tints.length&&m.faces.length===m.materials.length&&m.faces.length===m.uvs.length)
}
const post='Post/0/4/-16',sill='Oriel/1/3/7/S',slot='Window/0/2/7/S'
let count=0
for(const n of fs.readdirSync('examples/plans').filter(f=>f.endsWith('.json'))){
 const p=compile(require('../examples/plans/'+n))
 assert.equal(p.plan.length,p.components.length)
 const ids=new Set(p.components.map(c=>c.id))
 assert.equal(ids.size,p.plan.length)
 for(const id of Object.keys(p.recipe.overrides))assert(ids.has(id),id)
 for(const c of p.components){
  assert(c.fields.every(k=>knobs[k]||choices[k]))
  assert(c.fields.includes('shade'))
  assert(get(p,c.id))
 }
 for(const [name,m] of Object.entries(p.surfaces))meshCheck(m,name)
 count+=p.plan.length
}
const base=compile(recipe),raw=JSON.stringify(kit.Post)
const maxY=m=>Math.max(...m.verts.map(p=>p[1]))
const custom=compile({...recipe,overrides:{[post]:{postBend:7,postWidth:19},[sill]:{sillDepth:32,glazing:'open'},[slot]:{shutters:'closed'}}})
assert.notDeepEqual(get(custom,post).verts,get(base,post).verts)
assert.deepEqual(get(custom,'Post/0/10/-16'),get(base,'Post/0/10/-16'))
assert.equal(get(custom,sill).materials.includes('HoneyGlass'),false)
assert.equal(get(base,sill).materials.includes('HoneyGlass'),true)
assert(Math.abs(maxY(get(custom,sill))-.32)<1e-6)
assert(Math.abs(maxY(get(base,sill))-.27)<1e-6)
assert.equal(custom.components.filter(c=>c.kind==='Shutter').length,2)
assert.equal(JSON.stringify(kit.Post),raw)
assert.deepEqual(get(compile(recipe),post),get(base,post))
const ids=doc=>doc.components.map(c=>c.id)
const jp=base.components.filter(c=>c.kind==='Joist').map(c=>c.id)
assert(jp.length>2)
const altered={...recipe,overrides:{...recipe.overrides,[jp[0]]:{joistWidth:18},'Brace/1/2/7/S':{braceBend:-24}}}
const local=compile(altered)
assert.deepEqual(ids(base),ids(local))
assert.notDeepEqual(get(local,jp[0]),get(base,jp[0]))
assert.deepEqual(get(local,jp[1]),get(base,jp[1]))
assert.notDeepEqual(get(local,'Brace/1/2/7/S'),get(base,'Brace/1/2/7/S'))
assert.deepEqual(get(local,'Brace/1/4/7/S'),get(base,'Brace/1/4/7/S'))
const stable=new Set(ids(compile({...altered,bend:19,jetty:48})))
for(const id of Object.keys(altered.overrides))assert(stable.has(id),id)
for(const s of [-1,1]){
 const d=compile({...acorn,bend:s*20,beamBend:s*8,braceBend:s*24,postBend:s*8,timberVariation:100,postWidth:18,studWidth:8})
 for(const [key,m] of Object.entries(d.surfaces))meshCheck(m,key)
}
for(const overrides of [[],null,{[post]:{postWidth:29}},{[post]:{glazing:'amber'}},{[slot]:{shutters:'thin'}},{[sill]:{sillDepth:9}},{'Bad id':{}}])
 assert.throws(()=>compile({...recipe,overrides}))
const nav=walk(compile(acorn))
assert(!nav.valid(8.68,15.42,-.3,true))
assert(nav.valid(10,15.42,-.3,true))
console.log(count,'component IDs checked. Local shapes, shared meshes, inherited finishes, bent variants, validation and porch collision passed')
