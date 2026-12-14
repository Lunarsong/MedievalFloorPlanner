const assert=require('node:assert/strict')
const {compile}=require('./plan.cjs')
const {layout}=require('./campus.cjs')
const {navigation}=require('./campus-walk.cjs')
const {move}=require('./campus-edit.cjs')
const a=require('../examples/campuses/Asterfell.json'),g=require('../examples/campuses/Gloamkeep.json')
const {repeats}=require('./campus-uv.cjs')
for(const r of [a,g,require('../examples/campuses/Greyhaven.json'),require('../examples/campuses/Highmere.json'),move(a,'Archives',[-30,66]),{...g,gardens:false,palette:'frost',sweep:0}]){
 const d=compile(r),nav=navigation(d)
 assert.equal(d.plan.length,new Set(d.components.map(c=>c.id)).size)
 for(const [key,m] of Object.entries(d.surfaces)){
  assert(m.verts.flat().every(Number.isFinite)&&m.uvs.flat(2).every(Number.isFinite),key)
  assert.equal(m.faces.length,m.materials.length)
  for(const [i,f] of m.faces.entries()){
   const repeat=repeats[m.materials[i]]
   if(repeat)for(let j=0;j<3;j++){
    const distance=(p,q)=>Math.hypot(...p.map((v,k)=>v-q[k]))
    const k=(j+1)%3
    const world=distance(m.verts[f[j]],m.verts[f[k]])
    const mapped=distance(m.uvs[i][j],m.uvs[i][k])*repeat
    assert(Math.abs(world-mapped)<1e-5,key+' distorted UV '+i)
   }
   const [a,b,c]=f.map(i=>m.verts[i])
   const [x,y,z]=b.map((v,i)=>v-a[i]),[u,v,w]=c.map((v,i)=>v-a[i])
   assert(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)>1e-9,key+' collapsed face')
  }
 }
 const {paths}=layout(r)
 for(const l of paths){
  for(let i=l.floor;i<l.floor+l.count;i++)for(let j=-l.L/2-1;j<=l.L/2+1;j+=.14){
   const p=l.at.slice();p[l.k]+=j
   assert(nav.can(...p,i),l.id+' at '+p+' level '+i)
  }
 }
 for(const n of r.nodes.filter(n=>n.type!=='hall')){
  assert.equal(nav.station(...n.at).id,n.id)
  for(let f=0;f<n.levels;f++)assert(nav.can(...n.at,f))
 }
 for(let y=d.lo[1]-40;y<6;y+=.1)assert(nav.can(d.gate[0],y),'Gate at '+y)
 assert(!nav.can(4,d.lo[1]-10))
 assert(!nav.can(0,0,1))
 console.log(r.name,d.stats.triangles,'triangles. Checked all floors and',paths.length,'walkways.')
}
for(const change of [
 {links:[{from:'Archives',to:'EastChoir',type:'wall'}]},
 {links:[...a.links,a.links[1]]},
 {links:[{from:'Zenith',to:'Archives',type:'bridge',levels:9}]},
 {links:[{from:'Belfry',to:'EastChoir',type:'wing',levels:2}]},
 {nodes:[...a.nodes,a.nodes[0]]},
 {sweep:120},
 ...[null,{'0':['study']},{'0':'attic'},{'99':'library'},{'0.5':'chamber'},['study']].map(rooms=>({nodes:[{...a.nodes[0],rooms},...a.nodes.slice(1)]}))
])assert.throws(()=>compile({...a,...change}))
