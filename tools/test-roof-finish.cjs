const assert=require('node:assert/strict')
const {make}=require('./timber.cjs')
const {run,treatment}=require('./caps.cjs')
const {compile}=require('./plan.cjs')
const base=require('../examples/plans/Sunlark.json')

const subject=(opts={},type='ridge')=>make(g=>run(g,[[0,0,0],[1,0,1],[2,0,0]],[0,1],type,
 {trim:'hewn',trimWidth:40,trimTwist:13,trimBow:6,bands:'auto',...opts}))
const materials=m=>[...new Set(m.materials)].sort()
const primary=subject()
assert.deepEqual(materials(primary),['CutOak','Oak'])
assert.equal(primary.materials.filter(k=>k==='CutOak').length,12)
assert.deepEqual(materials(subject({bands:'bound'})),['CutOak','Metal','Oak'])
assert.deepEqual(materials(subject({trim:'capped'})),['SlateEdge'])
assert.deepEqual(materials(subject({valleyTrim:'channel'},'valley')),['Metal'])
assert.equal(treatment({trim:'capped'},'valley'),'channel')

// The grain coordinate is shared by every triangle on each cross section,
// including the control point in the middle of a pitched or twisted piece.
const stations=new Map()
primary.faces.forEach((face,i)=>{
 if(primary.materials[i]!=='Oak')return
 face.forEach((v,j)=>{
  const x=primary.verts[v][0],grain=primary.uvs[i][j][1]
  if(stations.has(x))assert.equal(grain,stations.get(x))
  stations.set(x,grain)
 })
})
assert(stations.has(1)&&stations.size>10)
let prev=-1
for(const x of [...stations.keys()].sort((a,b)=>a-b)){
 assert(stations.get(x)>prev,'Grain restarted before '+x)
 prev=stations.get(x)
}

const part=(doc,id)=>{
 const i=doc.components.findIndex(c=>c.id===id)
 assert(i>=0,id)
 const m=doc.surfaces[doc.plan[i][1]]
 for(const list of [m.verts,m.uvs])for(const a of list)assert(a.flat().every(Number.isFinite),id)
 return m
}
const lower='Flashing/1/5/5',upper='Flashing/2/2/1',bay='Oriel/1/3/7/S',dormer='Dormer/2/4/6/E'
const doc=compile(base)
for(const id of [bay,dormer]){
 const m=part(doc,id)
 for(const key of ['RoyalSlate','SlateEdge'])assert(m.materials.includes(key),id+' needs '+key)
}
assert.deepEqual(materials(part(doc,lower)),['SlateEdge'])
assert.deepEqual(materials(part(doc,upper)),['Chestnut','CutOak','Metal'])
const local=compile({...base,overrides:{...base.overrides,[lower]:{hipTrim:'hewn'}}})
assert.deepEqual(materials(part(local,lower)),['Chestnut','CutOak'])
assert.deepEqual(part(local,upper),part(doc,upper))
const bent=compile({...base,cover:'plum',bend:17,trim:'capped',valleyTrim:'channel',bands:'none'})
for(const id of [bay,dormer,upper,lower])assert(part(bent,id).materials.includes('SlateEdge'))
assert.notDeepEqual(part(bent,bay).tints,part(doc,bay).tints)
console.log('Continuous timber, optional straps, tiled caps, separate hip and valley finishes, bay and dormer roofs passed')

// A gable-to-gable beam ends beyond both raised verges. The only cuts
// on a carved beam are at its two real ends, past the flare.
const gable={rows:Array(4).fill('###'),gables:[[1,3,'S'],[1,0,'N']]}
for(const trim of ['hewn','oak','capped'])for(const carving of ['plain','compass']){
 const m=compile({...gable,trim,carving}).surfaces.Flashing
 if(trim==='capped')assert.deepEqual(materials(m),['SlateEdge'])
 else assert.equal(m.materials.filter(k=>k==='CutOak').length,12)
 const y=m.verts.map(p=>p[1])
 assert(Math.max(...y)>.515&&Math.min(...y)<-8.515)
}
const carved=part(compile({...base,carving:'compass'}),upper)
const end=k=>Math.min(...carved.faces.flatMap((f,i)=>carved.materials[i]===k?f.map(j=>carved.verts[j][1]):[]))
assert(end('Metal')<end('CutOak')&&end('Metal')>end('CutOak')-.13,'Jetty must carry compass onto the new end face')
