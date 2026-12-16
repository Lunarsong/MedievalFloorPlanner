const assert=require('node:assert/strict')
const {compile}=require('./plan.cjs')
const {toPlan}=require('./masonry.cjs')
const {walk}=require('./walk.cjs')
const {order}=require('./wagon-vault.cjs')
const {layout}=require('./campus.cjs')
const ref=require('../examples/buildings/Refectory.json')
const oak=require('../examples/buildings/OakHall.json')
const by=(d,prefix)=>d.plan.filter(([,key])=>key.startsWith(prefix))
const base=toPlan({type:'hall',palette:'ivory',portal:'carved',vault:'painted'})
function resize(R,D,H){
 const rows=Array.from({length:D},()=>'#'.repeat(R).padEnd(D,'.'))
 return {...base,rows,storeyHeight:H,gables:[[4,D-1,'S'],[4,0,'N']]}
}
function check(plan){
 const d=compile(plan),H=plan.storeyHeight
 const size=i=>new Set(d.cells.map(c=>c[i])).size
 const R=size(0),D=size(1)
 const roof=order({R,D,x:d.origin[0]},H,plan.vault)
 const n=Math.floor((D-4)/4.5)
 assert.deepEqual(compile(JSON.parse(JSON.stringify(d.recipe))).plan,d.plan)
 const nav=walk(d),p=nav.spawn('vault')
 assert(p.pitch>.6&&nav.valid(p.x,p.y,p.h))
 assert.equal(by(d,'Hammerbeam').length,0)
 assert.equal(by(d,'Vault@hallFrame').length,n*2+3)
 assert.equal(by(d,'Chandelier@paired').length,n*2)
 assert.equal(d.lamps.length,Math.ceil(n/2)*4)
 for(const [x,y,z,,,kind] of d.lamps){
  assert.equal(kind,'pendant')
  assert(Math.abs(Math.abs(x-d.origin[0])-4.18)<.001&&z>3.5)
  assert(by(d,'Chandelier@paired').some(q=>Math.abs(q[3]-y)<=2.25))
 }
 for(const [,key,,,z,rot] of d.plan){
  if(!rot||rot===180||!key.startsWith('Lancet@'))continue
  // Check the actual glazing. The backing wall still rises to the roof.
  const m=d.surfaces[key]
  for(const [i,f] of m.faces.entries())if(m.materials[i].includes('Glass'))
   for(const j of f)assert(m.verts[j][2]+z<roof.bed-2,key)
 }
 for(const [key,m] of Object.entries(d.surfaces)){
  if(!/^(Lining|Vault|InnerPortal|Hanging|Chandelier|Standards|Rose)/.test(key))continue
  assert(m.verts.flat().every(Number.isFinite)&&m.uvs.flat(2).every(Number.isFinite),key)
  for(const [i,f] of m.faces.entries()){
   const [a,b,c]=f.map(j=>m.verts[j])
   const [x,y,z]=b.map((v,i)=>v-a[i]),[u,v,w]=c.map((v,i)=>v-a[i])
   assert(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)>1e-9,key+' collapsed face '+i)
   if(key.startsWith('Lining')&&i<6){
    assert.equal(m.materials[i],'Chestnut')
    assert((y*w-z*v)*a[0]+(x*v-y*u)*(a[2]-roof.axis)<0,'Inverted soffit')
    for(const [k,j] of f.entries())assert.equal(m.uvs[i][k][1],m.verts[j][1]/2)
   }
  }
 }
 return d
}
for(const [plan,key,id,vault] of [[ref,'Asterfell','Refectory','painted'],[oak,'Greyhaven','OakHall','oak']]){
 const b=layout(require('../examples/campuses/'+key+'.json')).blocks.find(b=>b.id===id)
 assert.equal(b.design.vault,plan.vault)
 assert.equal(b.design.hallLight,plan.hallLight)
 const d=check({...plan,vault,hallLight:'lanterns'})
 assert.equal(by(d,'InnerPortal').length,plan===ref?2:0)
 assert.equal(by(d,'Hanging@').length>0,plan===ref)
 const [,k,x,y]=by(d,'Standards@')[0]
 const banner=d.surfaces[k].verts
 for(const [,key,u,v,,a] of d.plan){
  if(a!==180||Math.abs(v-y-1.55)>.01)continue
  for(const [offset,,radius] of d.surfaces[key].openings||[]){
   for(const [dx] of banner)assert(Math.abs(x+dx-u+offset)>radius,'Standard over opening')
  }
 }
}
for(const dims of [[9,10,10],[12,16,16.6],[17,20,11.5],[18,24,16.6]])check(resize(...dims))
const q=resize(11,14,14)
q.rows[0]='.'+q.rows[0].slice(1)
const fallback=compile(q)
assert(!by(fallback,'Lining@wagon').length&&by(fallback,'Hammerbeam').length)
assert.throws(()=>compile({...toPlan({type:'spire'}),vault:'oak'}),/vault/)
console.log('Painted and oak vaults, curved soffits, pendant stations, window clearance and plan fallback passed.')

// A saved light choice survives changes of ceiling and the fallback
// to open ties. Check the generated fittings, not just recipe fields.
for(const [vault,hallLight] of [['rib','lanterns'],['star','crystal'],['none','lanterns'],['oak','crystal'],['painted','candles'],['star','candles']]){
 const plan={...ref,vault,hallLight}
 const d=compile(plan)
 const fittings=by(d,'Chandelier@')
 assert.equal(fittings.length,4)
 for(const [,key] of fittings){
  const m=d.surfaces[key]
  assert.equal(key.startsWith('Chandelier@paired'),hallLight==='lanterns')
  assert.equal(m.materials.includes('Aether'),hallLight==='crystal')
  assert.equal(m.materials.includes('Honey'),hallLight==='lanterns')
  assert(m.verts.every(([x,y,z])=>z>2&&z<plan.storeyHeight&&Number.isFinite(x+y)))
 }
 assert(d.lamps.every(p=>p[5]==='pendant'))
 if(['star','rib'].includes(vault)){
  const m=d.surfaces[by(d,'Vault@hall')[0][1]]
  assert(m.tints.includes('184659'))
  assert(Object.values(m.smooth).every(n=>Math.abs(Math.hypot(...n)-1)<1e-6))
 }
}
for(const prop of ['hallLight','hallGable','ribFinish'])
 assert.throws(()=>compile({...ref,[prop]:'missing'}),/Invalid hall finish/)
console.log('Independent lights, enamel ribs, tie fallback and smooth vault normals passed.')
