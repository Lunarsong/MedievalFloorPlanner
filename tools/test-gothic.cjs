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
for(const stone of [star.stone,'ivory'])for(const towerShape of ['square','chamfer','round','octagon'])for(const gallery of 'SENW'){
 const d=compile({...star,towerShape,gallery,stairTurret:'inside',stone})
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
// A plaster web must have continuous UVs and smooth normals at its
// internal stations. Adjacent webs legitimately meet at a sharp rib.
for(const doc of [hall,d]){
 let seams=0
 for(const m of Object.values(doc.surfaces)){
  if(!m.smooth)continue
  const corners=new Map()
  for(const [j,face] of m.faces.entries())for(const [k,i] of face.entries()){
   const n=m.smooth[i]
   if(!n)continue
   // Smooth ribs also have sides and a top. The plaster web always
   // faces down, and every rib normal faces out of its own moulding.
   near(Math.hypot(...n),1)
   if(['fff1d9','ede6d9'].includes(m.tints[j]))assert(n[2]<0)
   else{
    const [a,b,c]=face.map(v=>m.verts[v])
    const [x,y,z]=b.map((v,i)=>v-a[i]),[u,v,w]=c.map((v,i)=>v-a[i])
    assert((y*w-z*v)*n[0]+(z*u-x*w)*n[1]+(x*v-y*u)*n[2]>0,'Inverted vault normal '+[j,k])
    const unit=repeats[m.materials[j]]
    if(unit){
     const next=(k+1)%3
     const distance=(p,q)=>Math.hypot(...p.map((s,t)=>s-q[t]))
     near(distance(m.verts[i],m.verts[face[next]]),unit*distance(m.uvs[j][k],m.uvs[j][next]))
    }
    // Separate ribs can meet with different texture origins.
    continue
   }
   const key=[...m.verts[i],...n].map(v=>Math.round(v*1e6)).join(',')
   const uv=m.uvs[j][k],prev=corners.get(key)
   if(prev&&prev.i!==i){
    near(prev.uv[0],uv[0])
    near(prev.uv[1],uv[1])
    seams++
   }
   corners.set(key,{uv,i})
  }
 }
 assert(seams>100)
}
for(const bendAxis of ['X','Y']){
 const bent=compile({...hall.recipe,ports:[],abutments:[],bendAxis,bend:20})
 const webs=Object.values(bent.surfaces).filter(m=>m.smooth)
 assert(webs.length)
 for(const web of webs)for(const [j,face] of web.faces.entries()){
  if(web.materials[j]!=='Limewash')continue
  for(const i of face){
   const n=web.smooth[i]
   assert(n&&n[2]<0)
   near(Math.hypot(...n),1)
  }
 }
}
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
console.log('32 gallery thresholds, tower details, vaults,',corners,'flagstone corners, continuous plaster and flue charts passed')
