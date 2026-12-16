const assert=require('node:assert/strict')
const {compile,solve}=require('./plan.cjs')
const {replaceDesign,layout}=require('./campus.cjs')
const {walk}=require('./walk.cjs')
const {navigation}=require('./campus-walk.cjs')
const house=require('../examples/buildings/Larkspur.json')
const chapter={...house,ports:[],abutments:[]}
const hingePair=d=>d.components.filter(c=>c.hinge).map(c=>c.hinge)
const single=compile(chapter)
assert.deepEqual(hingePair(single).map(v=>v.swing),[90,-90])
assert.equal(hingePair(compile({...house,doorStyles:[]})).length,0)
assert.throws(()=>solve({...house,bend:20}),/straight|bend/i)
const frame=single.components.find(c=>c.kind==='CollegeEntry')
assert(frame.fields.includes('glazing'))
for(const [glazing,glass] of [['open',[]],['clear',['ClearGlass']],['lit',['Honey']]]){
 const d=compile({...chapter,overrides:{[frame.id]:{glazing}}})
 const key=d.plan[d.components.findIndex(c=>c.id===frame.id)][1]
 const mesh=d.surfaces[key]
 // The lanterns below the transom stay lit even with an open fanlight.
 const panes=new Set(mesh.materials.filter((m,i)=>/Glass|Honey|Amber/.test(m)&&mesh.faces[i].some(k=>mesh.verts[k][2]>2.43)))
 assert.deepEqual([...panes],glass)
}
const w=walk(single),start=w.spawn('porch:0')
assert(w.advance(start,0,-3,false).y>16,'A closed door must stop the walker')
assert(w.advance(start,0,-3,true).y<15,'The paired doors must open a route')

// Widen the wings, go through Layout and back, then take the same walk
// from the landing through the library and up the tower staircase.
const base={version:1,kind:'campus',name:'Court',palette:'ivory',sweep:50,gardens:false,
 nodes:[{id:'House',at:[16,-8],type:'spire',levels:4}],links:[]}
for(const rows of [chapter.rows,chapter.rows.map(line=>line.replace(/2222\.$/,'22222'))]){
 const xEnd=rows===chapter.rows?15:16
 const wider={...chapter,rows,gables:chapter.gables.map(([x,y,s])=>[s==='E'?xEnd:x,y,s]),
  bays:chapter.bays.map(([f,x,y,s,k])=>[f,s==='E'?xEnd:x,y,s,k])}
 const site=JSON.parse(JSON.stringify(replaceDesign(base,'House',wider)))
 const plan=layout(site).blocks[0].design
 assert.deepEqual(plan.doorStyles,house.doorStyles)
 const reopened=compile(plan),campus=compile(site)
 assert.equal(hingePair(reopened).length,2)
 assert.equal(hingePair(campus).length,2)
 const nav=navigation(campus),well=campus.wells[0]
 const [x,y]=well.at,p={x:x+9,y:y-7.34,f:0,z:0}
 for(const [a,b] of [[x+9,y],[x,y],...nav.route(well,0,1)]){
  const n=Math.ceil(Math.hypot(a-p.x,b-p.y)/.08)
  const u=(a-p.x)/n,v=(b-p.y)/n
  for(let i=0;i<n;i++)assert(nav.move(p,p.x+u,p.y+v),'Route blocked at '+[p.x,p.y,p.z])
 }
 assert.equal(p.z,5)
 for(const [i,c] of campus.components.entries())if(c.hinge){
  assert.deepEqual(c.hinge.pivot,campus.plan[i].slice(2,5))
  assert.equal(campus.plan[i][5],c.hinge.closed+c.hinge.swing)
 }
}
console.log('Paired hinges, entrance clearance and resized residence stair route passed')
