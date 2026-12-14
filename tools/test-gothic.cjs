// Regress the fitted geometry, including the material coordinates in the
// mesh consumed by the browser and Blender.
const assert=require('node:assert/strict')
const {compile}=require('./plan.cjs')
const {navigation}=require('./campus-walk.cjs')
const {walk}=require('./walk.cjs')
const {repeats}=require('./campus-uv.cjs')
const star=require('../examples/buildings/Starspire.json')
const has=(d,k)=>d.components.some(c=>c.kind===k)
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' vs '+b)
const tile=a=>near(a,Math.round(a))
for(const towerShape of ['square','chamfer','round','octagon'])for(const gallery of 'SENW'){
 const d=compile({...star,towerShape,gallery,stairTurret:'inside'})
 const nav=navigation(d),c=d.levels[0].core,{dx,dy,depth}=c.gallery,f=d.recipe.floors-1
 const can=(dist,floor=f)=>nav.can(c.at[0]+(c.R+dist)*dx,c.at[1]+(c.R+dist)*dy,floor)
 for(let i=-10;i<18;i++)assert(can(i/10),[towerShape,gallery,i].join(' '))
 assert(!can(depth+.25)&&!can(depth*.6,f-1))
 const pose=walk(d).spawn('gallery')
 assert(nav.can(pose.x,-pose.y,f))
 assert(has(d,'Loggia')&&has(d,'Vault')&&has(d,'Archivolt'))
 assert.equal(new Set(d.components.map(c=>c.id)).size,d.plan.length)
}
assert.throws(()=>compile({...star,gallery:star.stairTurret}),/gallery/)
assert.throws(()=>compile({...star,ports:['0-2']}),/gallery/)
const d=compile(star)
assert.equal(d.levels[0].core.satellites.length,3)
const bare=compile({...star,cluster:'none',gallery:'none',vault:'none',apex:'centre',portal:'plain'})
for(const kind of ['Satellite','Loggia','Vault','Archivolt'])assert(!has(bare,kind))
const crown=d=>d.surfaces[d.plan.find(p=>p[1].startsWith('Cap@'))[1]].verts
assert.notDeepEqual(crown(d),crown(bare))
const hall=compile(require('../examples/buildings/ConcertHall.json'))
assert(has(hall,'Vault')&&!has(hall,'Hammerbeam'))
const wing=compile(require('../examples/buildings/Belfry.json'))
let corners=0
for(const doc of [d,wing])for(const [,key,x,y,z,a] of doc.plan){
 if(!/^(WingFlags|Landing|Apron|Loggia|Spandrel|OrielDeck)@/.test(key))continue
 const m=doc.surfaces[key],c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180)
 for(const [j,face] of m.faces.entries()){
  if(m.materials[j]!=='Flags'||face.some(i=>Math.abs(m.verts[i][2])>1e-6))continue
  for(const [k,i] of face.entries()){
   const [p,q]=m.verts[i],[u,v]=m.uvs[j][k]
   tile((x-doc.origin[0]+p*c-q*s)/repeats.Flags-u)
   tile((y-doc.origin[1]+p*s+q*c)/repeats.Flags-v)
   corners++
  }
 }
}
assert(corners>300)
const house=compile(require('../examples/plans/Starfall.json'))
const window=house.surfaces.Window
assert(window.materials.includes('HoneyGlass')&&!window.materials.includes('AmberGlass'))
let plaster=0
for(const [i,f] of window.faces.entries()){
 if(window.materials[i]!=='Limewash'||f.some(j=>window.verts[j][1]!==window.verts[f[0]][1]))continue
 for(const [k,j] of f.entries()){
  const [x,y,z]=window.verts[j],[u,v]=window.uvs[i][k]
  near(u,x/1.6);near(v,z/1.6);plaster++
 }
}
assert(plaster>100)
const phases=new Map()
let matches=0
for(const [key,m] of Object.entries(house.surfaces)){
 if(!/^Chimney1_(Breast|Crown)/.test(key))continue
 for(const [i,f] of m.faces.entries())if(m.materials[i]==='Fieldstone'){
  for(const [k,j] of f.entries()){
   const [x,y,z]=m.verts[j],[u,v]=m.uvs[i][k]
   if(Math.abs(v-z/1.72)>1e-6)continue
   const point=[x,y].join('/')
   if(phases.has(point)){tile(u-phases.get(point));matches++}
   phases.set(point,u)
  }
 }
}
assert(matches>30)
console.log('16 gallery thresholds, tower details, vaults,',corners,'flagstone corners, continuous plaster and flue charts passed')
