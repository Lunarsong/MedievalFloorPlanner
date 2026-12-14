// Regressions from the Mercer and Lantern walkthroughs. Work in metres on
// the actual finished meshes rather than relying on the visible camera.
const assert=require('node:assert/strict')
const {compile}=require('./plan.cjs')
const {families}=require('./components.cjs')
const mercer=require('../examples/plans/Mercer.json')
const report=require('./fixtures/LanternReport.json')
const mesh=(doc,id)=>doc.surfaces[doc.plan[doc.components.findIndex(c=>c.id===id)][1]]
const near=(x,y)=>Math.abs(x-y)<1e-6
for(const look of [{},{palette:'tudor'},{...families.starfall,family:'starfall'}]){
 const doc=compile({...mercer,...look})
 for(const name of ['Verge','Canopy','Flashing']){
  const nearWall=doc.surfaces[name].verts.filter(([x,y,z])=>y<-4&&y>-10&&z>3&&z<6)
  assert(nearWall.length>0)
  assert(nearWall.every(p=>p[0]>=10-1e-6),name+' has passed through the east wall')
 }
 const count=(re,f)=>doc.plan.filter(([layer,name])=>layer==='Floor'+f&&re.test(name)).length
 assert.equal(count(/^RailFoot/,0),0)
 assert.equal(count(/^RailFoot/,1),2)
 assert.equal(count(/^RailHead/,0),2)
 assert.equal(count(/^Guard/,1),4)
 if(look.family){
  for(const [i,c] of doc.components.entries())if(c.kind==='Post'&&c.layer==='Floor0'){
   const v=doc.surfaces[doc.plan[i][1]].verts
   assert(v.some(([x,y,z])=>y>.07&&z<=0),c.id+' floats at the skirting')
  }
 }
 const stair=doc.surfaces.Stair
 // Only the newels reach the front plane. The riser and the nosing
 // finish at different setbacks behind the post.
 for(const y of [.008,.019])assert(stair.verts.some(([x,w,z])=>x<.32&&near(y,w)&&z<=.2))
 assert(!stair.verts.some(([x,y,z])=>near(y,0)&&x>.315&&x<1.685))
}
let rows=['###...','###111','###111','###111','###...','###...']
for(let i=0;i<4;i++){
 const doc=compile({rows,floors:2,family:'starfall',trimWidth:42,trimTwist:-18})
 for(const name of ['Canopy','Verge','Flashing']){
  for(const [x,y] of doc.surfaces[name].verts)
   assert([x,-y,-x,y][i]+(i>1?6:-6)>=-1e-6,'abutment '+i+' '+name)
 }
 rows=rows[0].split('').map((_,j)=>rows.map(r=>r[j]).reverse().join(''))
}
const limited=compile(report).shutterStops
assert.deepEqual(limited.map(s=>s.degrees).sort((a,b)=>a-b),[110,110,124])
assert(limited.some(s=>s.id==='Shutter/0/8/2/W/R'))
for(const [glazing,expected] of [['open',[]],['clear',['ClearGlass']],['amber',['AmberGlass','HoneyGlass']],['lit',['Amber','Honey']]]){
 const doc=compile({...mercer,glazing,cover:'slate',overrides:{'Canopy/1/5/2':{cover:'clay'},'Oriel/1/3/7/S':{cover:'lapis'}}})
 const oriel=mesh(doc,'Oriel/1/3/7/S')
 assert(oriel.materials.includes('BlueTile'))
 assert(mesh(doc,'Canopy/1/5/2').materials.includes('ClayTile'))
 assert(doc.surfaces.Wing1_Canopy.materials.includes('Slates'))
 assert.deepEqual([...new Set(oriel.materials.filter(m=>/Glass$|^(Amber|Honey)$/.test(m)))].sort(),expected)
}
const {make}=require('./timber.cjs')
const {raised}=require('./caps.cjs')
for(const trim of ['lead','oak','gilt','copper']){
 const m=make(g=>raised(g,[0,0,1],[1,0,2],[0,1],true,{trim,trimWidth:29,trimTwist:12},(t,s,r)=>Math.abs(r)*.6))
 for(const sign of [-1,1])assert(m.verts.some(p=>sign*p[1]>.12),'missing valley rail')
 assert(m.verts.every(p=>Math.abs(p[1])>.02),'blocked valley')
}
const tall=compile({rows:Array(24).fill('#'.repeat(24)),floors:6})
assert.equal(tall.levels[5].cells.length,576)
assert.equal(tall.plan.filter(([,key])=>key==='Stair').length,5)
console.log('Mercer in three finishes, four rotated abutments, landing returns, post feet, shutter stops, bay glazing, mixed roof finishes, two-sided valleys and 24 × 24 × 6 passed')
// Sample both exposed sides of the studs against the measured top line
// of the separate gable rafter. The sampled head should lie inside its
// 170 mm section on either side of each post, even under a bowed roof.
for(const palette of ['natural','tudor','blue'])for(const postBend of [0,3]){
 const r={...mercer,jetty:0,family:'starfall',palette,postBend,postWidth:28,overrides:{'Canopy/2/2/1':{cover:'clay'}}}
 const doc=compile(r)
 const m=doc.surfaces.Wing1_Verge
 assert(m.tints.includes('973e3d'))
 assert.equal(m.tints.includes('ffdd78'),palette==='blue')
 for(const side of [1,-1]){
  const plane=d=>m.verts.filter(([x,y])=>near(y+16,side*d))
  const beam=plane(.135),posts=plane(.1225)
  const height=i=>Math.max(...beam.filter(([x])=>near(x,i)).map(p=>p[2]))
  // Check the centreline as well as the edges of the king post.
  assert(posts.some(([x,,z])=>near(x,7)&&near(z,height(7)-.081)),'Missing apex seat')
  for(let i=5;i<=9;i++){
   const group=posts.filter(([x])=>Math.abs(x-i)<.4)
   for(const sign of [-1,1]){
    const joint=group.filter(([x,,z])=>{
     const u=(x-i)*sign
     const inset=height(i)*(1-u)+height(i+sign)*u-z
     return u>0&&u<.2&&inset>.04&&inset<.13
    })
    assert(joint.length,'Unseated gable post '+[palette,side,i,sign])
   }
  }
 }
 const across=(f,d)=>f.some(j=>near(m.verts[j][1],-16-.38-d))
 assert(m.faces.some((f,i)=>m.materials[i]==='Metal'&&across(f,-.014)&&across(f,.031)),
  'Peg shank misses the outer trim')
}
console.log('Gable stud heads meet both faces of the rake in three palettes')
