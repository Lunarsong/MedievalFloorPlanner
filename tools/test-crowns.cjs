// The crown follows the measured tower. Changing the roof, glass or
// outline must preserve all the openings below it.
const assert=require('node:assert/strict')
const {compile}=require('./plan.cjs')
const {toPlan}=require('./masonry.cjs')
const {Vector3}=require('three')
const {navigation}=require('./campus-walk.cjs')
const {follow}=require('./test-stairs.cjs')
const count=(d,kind)=>d.components.filter(c=>c.kind===kind).length
const seed=toPlan({type:'orrery',palette:'ivory',towerWindows:'stacked',floors:4})
assert(!Object.hasOwn(seed,'crownStyle'))
const classic=compile(seed)
assert.equal(count(classic,'Zenith'),1)
assert.equal(count(classic,'Armillary'),0)
assert.deepEqual(compile({...seed,crownStyle:'classic'}).plan,classic.plan)
assert.throws(()=>compile({...seed,crownStyle:'unknown'}),/crown finish/)
assert.throws(()=>toPlan({type:'dome',crownStyle:null}),/crown finish/)

let triangles=0,seams=0
const checked=new Set()
function inspect(d){
 for(const [key,m] of Object.entries(d.surfaces)){
  if(!/^(Clock|Skirt|Zenith|Louvre|Armillary|Arcature|DrumLight|Cap)@|@stacked,/.test(key)||checked.has(key))continue
  checked.add(key)
  const stations=new Map()
  for(const [j,face] of m.faces.entries()){
   const [a,b,c]=face.map(i=>new Vector3(...m.verts[i]))
   const n=b.sub(a).cross(c.sub(a))
   assert(n.length()>1e-9,key+' collapsed triangle '+j)
   assert(m.uvs[j].flat().every(Number.isFinite),key+' invalid UV')
   triangles++
   if(m.materials[j]!=='Patina'||!m.smooth?.[face[0]])continue
   for(const [k,i] of face.entries()){
    const normal=new Vector3(...m.smooth[i])
    assert(Math.abs(normal.length()-1)<1e-6&&normal.dot(n)>0,key+' inverted copper')
    const uv=m.uvs[j][k]
    // Copper colour changes under each raised rib. Check all the
    // intervening seams including duplicate corners on adjacent strips.
    if(Math.abs(uv[0]-Math.round(uv[0]))<1e-6)continue
    const point=m.verts[i].map(t=>t.toFixed(7)).join(',')
    const p=stations.get(point)
    if(p&&p.i!==i){
     assert(normal.distanceTo(p.normal)<1e-6)
     assert.deepEqual(uv,p.uv)
     seams++
    }
    stations.set(point,{normal,uv,i})
   }
  }
 }
}
const r={...seed,crownStyle:'astral'}
const clock=compile(r)
assert.equal(count(clock,'Armillary'),1)
assert.deepEqual(clock.wells,classic.wells)
inspect(clock)
for(const [towerShape,N] of Object.entries({square:4,chamfer:8,round:12,octagon:8})){
 const plan={...r,towerShape,stairTurret:'E',gallery:'N',cluster:'pair',vault:'rib',buttresses:'stepped'}
 const t=compile(plan),well=t.wells[0]
 assert.equal(t.decks[0].polygon.length,N)
 assert.equal(count(t,'Skirt'),towerShape==='octagon'?0:1)
 assert.equal(count(t,'Clock'),4)
 assert.equal(count(t,'Louvre'),4)
 assert.equal(count(t,'Vault'),1)
 assert.equal(count(t,'Satellite'),2)
 assert.equal(count(t,'Loggia'),1)
 const nav=navigation(t),p={x:well.at[0],y:well.at[1],z:0,f:0}
 for(let f=0;f<3;f++){
  follow(nav,p,nav.route(well,f,1))
  assert.equal(p.f,f+1)
 }
 const wing=structuredClone(plan)
 wing.rows[5]='.2'+wing.rows[5].slice(2)
 const changed=compile({...wing,crownStyle:'gothic'})
 assert.equal(count(changed,'Clock'),4)
 assert.equal(count(changed,'Armillary'),0)
 assert.deepEqual(changed.wells,t.wells)
 assert.deepEqual(changed.decks[0].polygon,t.decks[0].polygon)
 inspect(t);inspect(changed)
}

// Check that changing one floor leaves the rest of its column intact.
const south=d=>d.plan.filter(p=>p[1].startsWith('Bay@stacked,')&&p[5]===0)
 .map(p=>p[1].split('@')[1].split(',').slice(-2).map(Number))
assert.deepEqual(south(clock),[[0,2],[1,2],[0,2],[1,2]])
assert.deepEqual(south(compile({...r,ports:['0-1']})),[[0,1],[0,2],[1,2]])
assert.deepEqual(south(compile({...r,bays:[[2,6,10,'S','window']]})),[[0,2],[1,2],[0,1]])
const bay=clock.plan.findIndex(p=>p[1].startsWith('Bay@stacked,')&&p[5]===0)
const {id,fields}=clock.components[bay]
assert(fields.includes('glazing')&&fields.includes('turretGlass'))
const mesh=(d,j)=>d.surfaces[d.plan[j][1]]
assert(mesh(clock,bay).materials.includes('JewelGlass'))
const open=compile({...r,overrides:{[id]:{glazing:'open'}}})
assert(!mesh(open,bay).materials.some(m=>m.includes('Glass')))
assert.deepEqual(open.plan[bay+1],clock.plan[bay+1])
const ruby=compile({...r,turretGlass:'plain',overrides:{[id]:{turretGlass:'ruby'}}})
assert(mesh(ruby,bay).tints.includes('a81b39'))
assert(!mesh(ruby,bay+1).materials.includes('JewelGlass'))

// On a terrace or a reduced footprint the height and seat are recomputed.
for(const R of [4,6,7,8,12]){
 const rows=Array(R+4).fill('.'.repeat(R+4))
 for(let i=0;i<R;i++)rows[i+2]='..'+'#'.repeat(R)+'..'
 for(const crownStyle of ['gothic','astral']){
  const d=compile({...r,rows,crownStyle,pitch:R===4?28:60})
  if(R>=6)assert.equal(d.levels[0].core.R,R)
  assert.equal(count(d,'Clock'),R<8?0:4)
  assert.equal(count(d,'Cap'),R<8?1:0)
  assert.deepEqual(d.plan.find(p=>/^(Cap|Zenith)@/.test(p[1])).slice(2,4),[R+4,-R-4])
  inspect(d)
 }
}
const dome=require('../examples/buildings/Astrology.json')
for(const apex of ['centre','west','east']){
 const d=compile({...dome,apex})
 const j=d.plan.findIndex(p=>p[1].startsWith('DrumLight@'))
 assert(count(d,'DrumLight')>=8)
 assert(mesh(d,j).materials.some(m=>m.includes('Glass')))
 const open=compile({...dome,apex,overrides:{[d.components[j].id]:{glazing:'open'}}})
 assert(!mesh(open,j).materials.some(m=>m.includes('Glass')))
 assert(mesh(open,j+1).materials.some(m=>m.includes('Glass')))
 inspect(d)
}
assert(seams>1000)
console.log('Clock seats, linked windows, glazing, stairs and dome sweeps passed.',triangles,'triangles and',seams,'smooth joins.')
