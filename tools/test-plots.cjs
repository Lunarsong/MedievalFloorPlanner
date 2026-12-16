const assert=require('node:assert/strict')
const {solve,compile}=require('./plan.cjs')
const {plots,solvePlots,preview,compileDrawing}=require('./plots.cjs')
const {siteFromPlots,layout,compileCampus}=require('./campus.cjs')
const {navigation}=require('./campus-walk.cjs')
const stock=require('../models/local-meshes.json')
const raw={name:'Twin lodges',rows:Array(5).fill('###....###'),floors:2,storeyHeight:5,
 bays:[[0,2,2,'E','door'],[0,7,2,'W','door']],doorStyles:[[7,2,'W','square']],
 roofStyles:[{at:[7,1],pitch:45}],gables:[[1,0,'N'],[8,4,'S']]}
const copy=structuredClone(raw)
assert.throws(()=>solve(raw),/islands/)
const {recipe,buildings}=plots(raw)
const drawing=compileDrawing(raw)
assert.equal(drawing.drawings.length,2)
assert.deepEqual(drawing.recipe,recipe)
assert.deepEqual(drawing.plan,preview(buildings,buildings[0]).plan)
assert.deepEqual(raw,copy)
assert.deepEqual(solvePlots(JSON.parse(JSON.stringify(recipe))).buildings.map(d=>d.recipe),buildings.map(d=>d.recipe))
const [a,b]=buildings
assert.equal(buildings.length,2)
assert(a.cells.every(([x])=>x<3))
assert(b.cells.every(([x])=>x>=7))
assert.equal(a.recipe.roofStyles.length,0)
assert.equal(b.recipe.roofStyles[0].pitch,45)
assert.equal(a.recipe.doorStyles.length,0)
assert.equal(b.recipe.doorStyles[0][3],'square')
for(const d of buildings){
 assert.equal(d.recipe.bays.length,1)
 assert.equal(d.recipe.gables.length,1)
 assert.equal(d.flights.length,1)
 assert.equal(d.doors.length,1)
 const whole=preview(buildings,d)
 assert.equal(whole.plan.length,whole.components.length)
 assert(whole.plan.every(([,key])=>whole.surfaces[key]||stock[key]))
 assert.equal(new Set(whole.components.map(c=>c.id)).size,whole.components.length)
 const paving=whole.plan.filter(([,key])=>key==='Setts').map(p=>p.slice(2,4).join())
 assert.equal(new Set(paving).size,paving.length)
}
const {site,adjusted}=siteFromPlots(buildings)
assert(!adjusted)
assert.deepEqual(site.nodes.map(n=>n.at),[[0,0],[14,0]])
assert.equal(compileCampus(site).stats.buildings,2)
const link={from:'Building1',to:'Building2',levels:1}
for(const type of ['path','bridge']){
 const r=structuredClone(site)
 if(type==='bridge')for(const n of r.nodes){n.plan.bays=[];n.plan.doorStyles=[]}
 r.links.push({...link,type})
 const d=compileCampus(r),nav=navigation(d),path=layout(r).paths[0]
 for(let x=-path.L/2;x<=path.L/2;x+=.125)assert(nav.can(x+path.at[0],path.at[1],path.floor),type+' blocked at '+x)
}
const close=plots({rows:['#.#']}).buildings
assert(siteFromPlots(close).adjusted)
assert.equal(solvePlots({rows:['#.', '.#']}).buildings.length,2)
const mixed=solvePlots({rows:Array(5).fill('##...11'),floors:2})
assert.deepEqual(mixed.buildings.map(d=>d.recipe.floors),[2,1])
assert.throws(()=>plots({rows:['#.#'],floors:2}),/Building 1/)
assert.throws(()=>plots({rows:['#.#'],bays:[[0,1,0,'S','door']]}),/occupied/)
const bridged={rows:Array(5).fill('##....##'),floors:2,bridges:[{at:[2,1],axis:'X',length:4}]}
const joined=plots(bridged)
assert.equal(joined.buildings.length,1)
assert.deepEqual(joined.buildings[0].plan,compile(bridged).plan)
const third=plots({...bridged,rows:Array(5).fill('##....##..##')})
assert.deepEqual(third.buildings.map(b=>b.recipe.bridges.length),[1,0])
assert.throws(()=>plots({...bridged,bridges:[{at:[2,1],axis:'X',length:3}]}),/full-height/)
console.log('Detached footprints, single building parity, links, floors and traversal passed.')
